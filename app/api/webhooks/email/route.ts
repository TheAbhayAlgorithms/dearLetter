import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";

const eventSchema = z.object({
  type: z.string(),
  data: z.object({
    id: z.string(),
    to: z.array(z.string()).optional(),
  }).passthrough(),
});

export async function POST(request: Request) {
  const secret = process.env.EMAIL_WEBHOOK_SECRET;
  const signature = request.headers.get("x-webhook-signature");
  if (!secret || !signature) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 401 });
  }
  const raw = await request.text();
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const supplied = Buffer.from(signature);
  const calculated = Buffer.from(expected);
  if (supplied.length !== calculated.length || !timingSafeEqual(supplied, calculated)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  const eventType = parsed.data.type;
  const providerId = parsed.data.data.id;
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });

  const event = eventType === "delivered"
    ? "delivered"
    : eventType === "bounced"
      ? "bounced"
      : eventType === "complained"
        ? "complained"
        : "sent";
  await pool.query(
    `INSERT INTO delivery_events (letter_id, provider_message_id, event)
     SELECT letter_id, $1, $2
     FROM delivery_events
     WHERE provider_message_id = $1
     LIMIT 1`,
    [providerId, event],
  );
  if (event === "delivered") {
    await pool.query(
      `UPDATE letters SET status = 'delivered'
       WHERE id = (
         SELECT letter_id FROM delivery_events WHERE provider_message_id = $1 LIMIT 1
       )`,
      [providerId],
    );
  } else if (event === "bounced") {
    await pool.query(
      `UPDATE letters SET status = 'retrying', next_attempt_at = now() + interval '30 minutes',
              last_error = 'Hard bounce'
       WHERE id = (
         SELECT letter_id FROM delivery_events WHERE provider_message_id = $1 LIMIT 1
       )`,
      [providerId],
    );
  }
  return NextResponse.json({ status: "received" });
}
