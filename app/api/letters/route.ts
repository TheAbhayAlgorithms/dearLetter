import { NextResponse } from "next/server";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { decryptLetter, encryptLetter } from "@/lib/encryption";
import { allowRequest } from "@/lib/rate-limit";
import { deliveryDateAtNine, isValidFutureDate } from "@/lib/schedule";
import { emailProvider } from "@/lib/email";
const schema = z.object({
  title: z.string().max(160).optional(),
  body: z.string().trim().min(1).max(100000),
  email: z.string().trim().email().max(254),
  deliveryDate: z.string(),
  timezone: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  if (!allowRequest(`letter:${ip}`, 5)) {
    return NextResponse.json({ error: "Too many letters. Please wait before trying again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the letter details." }, { status: 400 });
  }

  const { title, body, email, deliveryDate, timezone } = parsed.data;
  if (!isValidFutureDate(deliveryDate)) {
    return NextResponse.json({ error: "Choose a delivery date from tomorrow to 50 years ahead." }, { status: 400 });
  }

  let sendAt: Date;
  try {
    sendAt = deliveryDateAtNine(deliveryDate, timezone);
  } catch {
    return NextResponse.json({ error: "Please choose a valid time zone." }, { status: 400 });
  }

  const pool = getPool();
  if (!pool) {
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.json({ status: "verification_required", preview: true });
    }
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const userResult = await client.query(
      `INSERT INTO users (email, timezone)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET timezone = EXCLUDED.timezone
       RETURNING id`,
      [email.toLowerCase(), timezone],
    );
    const userId = userResult.rows[0].id as string;
    const encrypted = encryptLetter(body);
    const letterResult = await client.query(
      `INSERT INTO letters (
         user_id, title, encrypted_body, encrypted_data_key, delivery_date,
         timezone, send_at_utc, status, written_at, idempotency_key
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', now(), $8)
       RETURNING id`,
      [
        userId,
        title || null,
        encrypted.encryptedBody,
        encrypted.encryptedDataKey,
        deliveryDate,
        timezone,
        sendAt,
        `letter-${randomBytes(18).toString("hex")}`,
      ],
    );
    const letterId = letterResult.rows[0].id as string;
    const rawToken = randomBytes(32).toString("base64url");
    const hashedToken = createHash("sha256").update(rawToken).digest("hex");
    await client.query(
      `INSERT INTO auth_tokens (hashed_token, user_id, purpose, expires_at)
       VALUES ($1, $2, 'seal', now() + interval '24 hours')`,
      [hashedToken, userId],
    );
    await client.query("COMMIT");

    const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
    await emailProvider().send({
      to: email,
      subject: "Confirm your letter to the future",
      text: `Open this link to seal your letter:\n${baseUrl}/verify/${rawToken}?letter=${letterId}\n\nThis link expires in 24 hours.`,
      html: `<p>Open this link to seal your letter:</p><p><a href="${baseUrl}/verify/${rawToken}?letter=${letterId}">Confirm and seal letter</a></p><p>This link expires in 24 hours.</p>`,
    });
    return NextResponse.json({ status: "verification_required" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Could not create letter", error);
    return NextResponse.json({ error: "We could not prepare the letter. Please try again." }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function GET() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Session secret is not configured." }, { status: 503 });
  }
  const cookieStore = await cookies();
  const session = cookieStore.get("dear_later_session")?.value;
  if (!session) {
    return NextResponse.json({ error: "Sign in to view your letters." }, { status: 401 });
  }
  const [userId, suppliedSignature] = session.split(".");
  if (!userId || !suppliedSignature) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }
  const expected = createHmac("sha256", secret).update(userId).digest();
  const supplied = Buffer.from(suppliedSignature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ letters: [] });
  }
  const result = await pool.query(
    `SELECT id, title, delivery_date, written_at, sealed_at, sent_at,
            status, encrypted_body, encrypted_data_key
     FROM letters WHERE user_id = $1
     ORDER BY written_at DESC`,
    [userId],
  );
  const letters = result.rows.map((letter) => ({
    id: letter.id,
    title: letter.title,
    deliveryDate: letter.delivery_date,
    writtenAt: letter.written_at,
    sealedAt: letter.sealed_at,
    sentAt: letter.sent_at,
    status: letter.status,
    body:
      letter.status === "sent" || letter.status === "delivered"
        ? decryptLetter(letter.encrypted_body, letter.encrypted_data_key)
        : null,
  }));
  return NextResponse.json({ letters });
}
