import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export async function getSessionUserId(): Promise<string | null> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const cookieStore = await cookies();
  const session = cookieStore.get("dear_later_session")?.value;
  if (!session) return null;
  const separator = session.lastIndexOf(".");
  if (separator < 1) return null;
  const userId = session.slice(0, separator);
  const supplied = Buffer.from(session.slice(separator + 1), "base64url");
  const expected = createHmac("sha256", secret).update(userId).digest();
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return null;
  }
  return userId;
}
