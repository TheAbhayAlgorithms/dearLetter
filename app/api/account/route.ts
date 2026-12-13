import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { z } from "zod";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to view account data." }, { status: 401 });
  }
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }
  const result = await pool.query(
    "SELECT email, backup_email FROM users WHERE id = $1",
    [userId],
  );
  if (!result.rowCount) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  return NextResponse.json({
    email: result.rows[0].email,
    backupEmail: result.rows[0].backup_email,
  });
}

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to update account data." }, { status: 401 });
  }
  const parsed = z.object({
    backupEmail: z.string().email().max(254).optional().nullable(),
  }).safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid backup email." }, { status: 400 });
  }
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }
  await pool.query(
    "UPDATE users SET backup_email = $1 WHERE id = $2",
    [parsed.data.backupEmail?.toLowerCase() || null, userId],
  );
  return NextResponse.json({ status: "updated" });
}

export async function DELETE() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Sign in to delete account data." }, { status: 401 });
  }
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }
  await pool.query("DELETE FROM users WHERE id = $1", [userId]);
  const response = NextResponse.json({ status: "deleted" });
  response.cookies.set("dear_later_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
