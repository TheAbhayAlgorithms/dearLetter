import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { decryptLetter } from "@/lib/encryption";
import { emailProvider } from "@/lib/email";
import { overdueNote, renderLetterHtml, retryDelayMinutes } from "@/lib/delivery";
import { stripHighlightMarkup } from "@/lib/highlights";
import { generateLetterPdf } from "@/lib/pdf";

export async function GET(request: Request) {
  return POST(request);
}

export async function POST(request: Request) {
  if (process.env.CRON_SECRET) {
    const provided = request.headers.get("authorization");
    if (provided !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
  }
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ status: "ok", processed: 0, configured: false });
  }

  const client = await pool.connect();
  let processed = 0;
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO worker_health (name, last_ran_at)
       VALUES ('delivery', now())
       ON CONFLICT (name) DO UPDATE SET last_ran_at = EXCLUDED.last_ran_at`,
    );
    const result = await client.query(
      `SELECT l.*, u.email, u.backup_email
       FROM letters l
       JOIN users u ON u.id = l.user_id
       WHERE (
           l.status IN ('sealed', 'retrying')
           OR (l.status = 'sending' AND (l.next_attempt_at IS NULL OR l.next_attempt_at <= now()))
         )
         AND l.send_at_utc <= now()
         AND (l.next_attempt_at IS NULL OR l.next_attempt_at <= now())
       ORDER BY l.send_at_utc
       LIMIT 25
       FOR UPDATE SKIP LOCKED`,
    );

    for (const letter of result.rows) {
      await client.query(
        `UPDATE letters
         SET status = 'sending',
             attempt_count = attempt_count + 1,
             next_attempt_at = now() + interval '10 minutes'
         WHERE id = $1`,
        [letter.id],
      );
      try {
        const body = decryptLetter(letter.encrypted_body, letter.encrypted_data_key);
        const written = new Intl.DateTimeFormat("en-GB", {
          dateStyle: "long",
        }).format(new Date(letter.written_at));
        const provider = emailProvider();
        const recipient =
          letter.last_error === "Hard bounce" && letter.backup_email
            ? letter.backup_email
            : letter.email;
        const lateNote = overdueNote(new Date(letter.send_at_utc));
        const subject = letter.title
          ? `A letter from ${written}`
          : "A letter from your past";
        const plainBody = stripHighlightMarkup(body);
        const pdfBuffer = await generateLetterPdf({
          title: letter.title,
          body,
          writtenLabel: `Written ${written}`,
        });
        const sent = await provider.send({
          to: recipient,
          subject,
          idempotencyKey: letter.idempotency_key,
          text: `You wrote this on ${written}. Your letter is attached as a PDF.\n\n${plainBody}${lateNote}\n\nWrite back to your future self: ${process.env.APP_URL ?? "http://localhost:3000"}`,
          html: `<p>You wrote this on ${written}. Your letter is attached as a PDF.</p><article>${renderLetterHtml(body)}</article>${lateNote ? `<p><em>${renderLetterHtml(lateNote.trim())}</em></p>` : ""}<p><a href="${process.env.APP_URL ?? "http://localhost:3000"}">Write back to your future self</a></p>`,
          attachments: [
            {
              filename: `dear-later-${new Date(letter.written_at).toISOString().slice(0, 10)}.pdf`,
              content: pdfBuffer,
            },
          ],
        });
        await client.query(
          `UPDATE letters SET status = 'sent', sent_at = now(), last_error = NULL
           WHERE id = $1`,
          [letter.id],
        );
        await client.query(
          `INSERT INTO delivery_events (letter_id, provider_message_id, event)
           VALUES ($1, $2, 'sent')`,
          [letter.id, sent.id],
        );
        processed++;
      } catch (error) {
        const attempt = Number(letter.attempt_count) + 1;
        const minutes = retryDelayMinutes(attempt);
        await client.query(
          `UPDATE letters
           SET status = $2, next_attempt_at = now() + ($3 * interval '1 minute'),
               last_error = $4
           WHERE id = $1`,
          [
            letter.id,
            attempt >= 5 ? "failed" : "retrying",
            minutes,
            error instanceof Error ? error.message : "Delivery failed",
          ],
        );
      }
    }
    await client.query("COMMIT");
    return NextResponse.json({ status: "ok", processed });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Delivery run failed", error);
    return NextResponse.json({ error: "Delivery run failed." }, { status: 500 });
  } finally {
    client.release();
  }
}
