import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { decryptLetter, encryptLetter } from "@/lib/encryption";
import { allowRequest } from "@/lib/rate-limit";
import { deliveryDateAtNine, isValidFutureDate } from "@/lib/schedule";
import { emailProvider } from "@/lib/email";
import { getSessionUserId } from "@/lib/session";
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
  if (!allowRequest(`letter:${ip}`, 5, 24 * 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "You have used all 5 letter slots for today. Please come back tomorrow." },
      { status: 429 },
    );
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
    const dailyResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM letters
       WHERE user_id = $1 AND written_at >= now() - interval '24 hours'`,
      [userId],
    );
    if (Number(dailyResult.rows[0]?.count ?? 0) >= 5) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "You have used all 5 letter slots for today. Please come back tomorrow." },
        { status: 429 },
      );
    }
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
  if (!process.env.SESSION_SECRET) {
    return NextResponse.json({ error: "Session secret is not configured." }, { status: 503 });
  }
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to view your letters." }, { status: 401 });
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
  const usedToday = result.rows.filter((letter) => {
    if (!letter.written_at) return false;
    return Date.now() - new Date(letter.written_at).getTime() < 24 * 60 * 60 * 1000;
  }).length;
  return NextResponse.json({ letters, usedToday });
}
