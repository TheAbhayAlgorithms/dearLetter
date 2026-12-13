import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { emailProvider } from "@/lib/email";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  if (!allowRequest(`signin:${ip}`, 5)) {
    return NextResponse.json({ error: "Too many sign-in requests. Please wait." }, { status: 429 });
  }
  const parsed = z.object({ email: z.string().trim().email().max(254) }).safeParse(
    await request.json(),
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ status: "link_sent" });
  }

  const client = await pool.connect();
  try {
    const userResult = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      [parsed.data.email.toLowerCase()],
    );
    if (!userResult.rowCount) {
      return NextResponse.json({ status: "link_sent" });
    }

    const rawToken = randomBytes(32).toString("base64url");
    const hashedToken = createHash("sha256").update(rawToken).digest("hex");
    await client.query(
      `INSERT INTO auth_tokens (hashed_token, user_id, purpose, expires_at)
       VALUES ($1, $2, 'signin', now() + interval '15 minutes')`,
      [hashedToken, userResult.rows[0].id],
    );
    await emailProvider().send({
      to: parsed.data.email,
      subject: "Sign in to Dear Later",
      text: `Open this link to sign in:\n${process.env.APP_URL ?? "http://localhost:3000"}/auth/verify/${rawToken}`,
      html: `<p>Open this link to sign in:</p><p><a href="${process.env.APP_URL ?? "http://localhost:3000"}/auth/verify/${rawToken}">Sign in to Dear Later</a></p><p>This link expires in 15 minutes.</p>`,
    });
    return NextResponse.json({ status: "link_sent" });
  } finally {
    client.release();
  }
}
