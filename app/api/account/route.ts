import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";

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
