import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const hashed = createHash("sha256").update(token).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT user_id, payload FROM auth_tokens
       WHERE hashed_token = $1 AND purpose = 'email_change'
         AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [hashed],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Invalid or expired link." }, { status: 400 });
    }
    const { letterId, email } = result.rows[0].payload as { letterId: string; email: string };
    const userId = result.rows[0].user_id as string;
    await client.query(
      "UPDATE users SET email = $1, email_verified_at = now() WHERE id = $2",
      [email, userId],
    );
    await client.query(
      "UPDATE letters SET status = 'sealed' WHERE id = $1 AND user_id = $2",
      [letterId, userId],
    );
    await client.query(
      "UPDATE auth_tokens SET used_at = now() WHERE hashed_token = $1",
      [hashed],
    );
    await client.query("COMMIT");
    return NextResponse.json({ status: "email_verified" });
  } catch {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Could not verify the email." }, { status: 500 });
  } finally {
    client.release();
  }
}
