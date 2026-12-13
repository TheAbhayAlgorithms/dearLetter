import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function GET() {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ healthy: false, reason: "database_not_configured" }, { status: 503 });
  }
  const result = await pool.query(
    "SELECT last_ran_at FROM worker_health WHERE name = 'delivery'",
  );
  if (!result.rowCount) {
    return NextResponse.json({ healthy: false, reason: "worker_never_ran" }, { status: 503 });
  }
  const lastRan = new Date(result.rows[0].last_ran_at as string);
  const healthy = Date.now() - lastRan.getTime() <= 15 * 60 * 1000;
  return NextResponse.json(
    { healthy, lastRanAt: lastRan.toISOString() },
    { status: healthy ? 200 : 503 },
  );
}
