import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { deliveryDateAtNine, isValidFutureDate } from "@/lib/schedule";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage this letter." }, { status: 401 });
  const { id } = await context.params;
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
  if (parsed.data.email) {
    updates.push(`email = $${values.length + 3}`);
    values.push(parsed.data.email.toLowerCase());
  }

  if (!updates.length) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  const result = await pool.query(
    `UPDATE letters SET ${updates.join(", ")}
     FROM users
     WHERE letters.id = $1
       AND letters.user_id = $2
       AND users.id = letters.user_id
       AND letters.status = 'sealed'
     RETURNING letters.id`,
    [id, userId, ...values],
  );
  if (!result.rowCount) {
    return NextResponse.json({ error: "This letter can no longer be changed." }, { status: 409 });
  }
  if (parsed.data.email) {
    await pool.query(
      "UPDATE users SET email = $1, email_verified_at = NULL WHERE id = $2",
      [parsed.data.email.toLower(), userId],
    );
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
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const result = await pool.query(
    "DELETE FROM letters WHERE id = $1 AND user_id = $2 AND status IN ('draft', 'sealed', 'retrying', 'failed') RETURNING id",
    [id, userId],
  );
  if (!result.rowCount) return NextResponse.json({ error: "This letter cannot be deleted." }, { status: 409 });
  return NextResponse.json({ status: "deleted" });
}
