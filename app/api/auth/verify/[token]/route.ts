import { createHash, createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  const hashed = createHash("sha256").update(token).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT user_id FROM auth_tokens
       WHERE hashed_token = $1 AND purpose = 'signin'
         AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [hashed],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Invalid or expired link." }, { status: 400 });
    }
    await client.query(
      "UPDATE auth_tokens SET used_at = now() WHERE hashed_token = $1",
      [hashed],
    );
    await client.query("COMMIT");

    const userId = result.rows[0].user_id as string;
    const secret = process.env.SESSION_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "Session secret is not configured." }, { status: 503 });
    }
    const signature = createHmac("sha256", secret).update(userId).digest("base64url");
    const response = NextResponse.json({ status: "signed_in" });
    response.cookies.set("dear_later_session", `${userId}.${signature}`, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Could not sign in." }, { status: 500 });
  } finally {
    client.release();
  }
}
