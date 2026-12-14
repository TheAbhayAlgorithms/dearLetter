import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { deliveryDateAtNine, isValidFutureDate } from "@/lib/schedule";
import { emailProvider } from "@/lib/email";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage this letter." }, { status: 401 });
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Letter not found." }, { status: 404 });
  }
  const parsed = z.object({
    deliveryDate: z.string().optional(),
    email: z.string().email().max(254).optional(),
  }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Check the new letter details." }, { status: 400 });

  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const updates: string[] = [];
  const values: Array<string | Date> = [];

  if (parsed.data.deliveryDate) {
    if (!isValidFutureDate(parsed.data.deliveryDate)) {
      return NextResponse.json({ error: "Choose a valid future date." }, { status: 400 });
    }
    const letter = await pool.query(
      "SELECT timezone FROM letters WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    if (!letter.rowCount) return NextResponse.json({ error: "Letter not found." }, { status: 404 });
    const timezone = letter.rows[0].timezone as string;
    let sendAt: Date;
    try {
      sendAt = deliveryDateAtNine(parsed.data.deliveryDate, timezone);
    } catch {
      return NextResponse.json({ error: "Time zone could not be resolved." }, { status: 400 });
    }
    updates.push(`delivery_date = $${values.length + 3}`, `send_at_utc = $${values.length + 4}`);
    values.push(parsed.data.deliveryDate, sendAt);
  }
  if (!updates.length && !parsed.data.email) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const ownership = await pool.query(
    "SELECT id FROM letters WHERE id = $1 AND user_id = $2 AND status = 'sealed'",
    [id, userId],
  );
  if (!ownership.rowCount) {
    return NextResponse.json({ error: "This letter can no longer be changed." }, { status: 409 });
  }

  if (updates.length) {
    await pool.query(
      `UPDATE letters SET ${updates.join(", ")}
       WHERE id = $1 AND user_id = $2 AND status = 'sealed'`,
      [id, userId, ...values],
    );
  }
  if (parsed.data.email) {
    const rawToken = randomBytes(32).toString("base64url");
    const hashedToken = createHash("sha256").update(rawToken).digest("hex");
    await pool.query(
      `INSERT INTO auth_tokens (hashed_token, user_id, purpose, payload, expires_at)
       VALUES ($1, $2, 'email_change', $3, now() + interval '24 hours')`,
      [hashedToken, userId, JSON.stringify({ letterId: id, email: parsed.data.email.toLowerCase() })],
    );
    const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
    await emailProvider().send({
      to: parsed.data.email,
      subject: "Confirm this email for Dear Later",
      text: `Open this link to use this address for your letter:\n${baseUrl}/verify-email/${rawToken}`,
      html: `<p>Open this link to use this address for your letter:</p><p><a href="${baseUrl}/verify-email/${rawToken}">Confirm email address</a></p>`,
    });
  }
  return NextResponse.json({ status: "updated" });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage this letter." }, { status: 401 });
  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Letter not found." }, { status: 404 });
  }
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const result = await pool.query(
    "DELETE FROM letters WHERE id = $1 AND user_id = $2 AND status IN ('draft', 'sealed', 'retrying', 'failed') RETURNING id",
    [id, userId],
  );
  if (!result.rowCount) return NextResponse.json({ error: "This letter cannot be deleted." }, { status: 409 });
  return NextResponse.json({ status: "deleted" });
}
