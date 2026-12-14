import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const { searchParams } = new URL(request.url);
  const letterId = searchParams.get("letter");
  const pool = getPool();
  if (!pool || !letterId || !z.string().uuid().safeParse(letterId).success) {
    return NextResponse.json({ error: "Invalid or expired link." }, { status: 400 });
  }

  const hashed = createHash("sha256").update(token).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tokenResult = await client.query(
      `SELECT user_id FROM auth_tokens
       WHERE hashed_token = $1 AND purpose = 'seal'
         AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [hashed],
    );
    if (!tokenResult.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Invalid or expired link." }, { status: 400 });
    }

    const userId = tokenResult.rows[0].user_id as string;
    const result = await client.query(
      `UPDATE letters SET status = 'sealed', sealed_at = now()
       WHERE id = $1 AND user_id = $2 AND status = 'draft'
       RETURNING id`,
      [letterId, userId],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "This letter is no longer awaiting confirmation." }, { status: 409 });
    }
    await client.query(
      "UPDATE auth_tokens SET used_at = now() WHERE hashed_token = $1",
      [hashed],
    );
    await client.query("COMMIT");
    return NextResponse.json({ status: "sealed" });
  } catch {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Could not seal the letter." }, { status: 500 });
  } finally {
    client.release();
  }
}
