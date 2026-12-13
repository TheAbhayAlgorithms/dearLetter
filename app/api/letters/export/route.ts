import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { decryptLetter } from "@/lib/encryption";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in to export letters." }, { status: 401 });
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  const result = await pool.query(
    `SELECT title, encrypted_body, encrypted_data_key, delivery_date, written_at, status
     FROM letters WHERE user_id = $1 ORDER BY written_at`,
    [userId],
  );
  const exportData = result.rows.map((letter) => ({
    title: letter.title,
    body:
      letter.status === "sent" || letter.status === "delivered"
        ? decryptLetter(letter.encrypted_body, letter.encrypted_data_key)
        : null,
    deliveryDate: letter.delivery_date,
    writtenAt: letter.written_at,
    status: letter.status,
  }));
  return NextResponse.json(
    { exportedAt: new Date().toISOString(), letters: exportData },
    { headers: { "Content-Disposition": 'attachment; filename="dear-later-export.json"' } },
  );
}
