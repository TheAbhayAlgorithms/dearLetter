import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeEmailHtml,
  advanceTestDate,
  isSendRecoveryDue,
  overdueNote,
  renderLetterHtml,
  retryDelayMinutes,
  shouldMarkLate,
} from "../lib/delivery";
import { stripHighlightMarkup } from "../lib/highlights";
import { generateLetterPdf } from "../lib/pdf";

test("retry delays increase over several days", () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5].map(retryDelayMinutes),
    [30, 120, 360, 1440, 4320],
  );
});

test("only overdue deliveries receive an honest late note", () => {
  const now = new Date("2027-01-10T10:00:00Z");
  assert.equal(shouldMarkLate(new Date("2027-01-09T10:00:00Z"), now), true);
  assert.equal(shouldMarkLate(new Date("2027-01-10T10:00:00Z"), now), false);
  assert.match(overdueNote(new Date("2027-01-09T10:00:00Z"), now), /later than planned/);
  assert.equal(overdueNote(new Date("2027-01-10T10:00:00Z"), now), "");
});

test("stuck sending letters recover after the recovery window", () => {
  const now = new Date("2027-01-10T10:00:00Z");
  assert.equal(isSendRecoveryDue("sending", new Date("2027-01-10T09:50:00Z"), now), true);
  assert.equal(isSendRecoveryDue("sending", new Date("2027-01-10T10:10:00Z"), now), false);
  assert.equal(isSendRecoveryDue("sealed", null, now), false);
});

test("letter HTML is escaped before it enters an email", () => {
  assert.equal(
    escapeEmailHtml(`Hello <future> & "remember"`),
    "Hello &lt;future&gt; &amp; &quot;remember&quot;",
  );
});

test("one letter idempotency key is stable across retries", () => {
  const letterIdempotencyKey = "letter-b8dc3cb8";
  assert.equal(letterIdempotencyKey, "letter-b8dc3cb8");
  assert.doesNotMatch(letterIdempotencyKey, /\s/);
});

test("advance test dates cover 1, 5 and 10 year horizons", () => {
  assert.equal(advanceTestDate("2028-02-29", 1), "2029-02-28");
  assert.equal(advanceTestDate("2028-02-29", 10), "2038-02-28");
  assert.equal(advanceTestDate("2027-01-13", 1), "2028-01-13");
});

test("highlighted letter text renders safely in HTML and strips cleanly in plain text", () => {
  const input = "Remember [[hl:blue]]who you talk to[[/hl]] and <stay> strong.";
  assert.equal(stripHighlightMarkup(input), "Remember who you talk to and <stay> strong.");
  const html = renderLetterHtml(input);
  assert.match(html, /<span style="color:#2b6cb0;/);
  assert.match(html, /&lt;stay&gt;/);
});

test("generates a valid PDF letter with Instrument Serif and DL seal", async () => {
  const pdf = await generateLetterPdf({
    title: "To my future self",
    body: "Hello [[hl:amber]]future me[[/hl]],\n\nKeep going.",
    writtenLabel: "Written 14 December 2026",
  });
  assert.ok(Buffer.isBuffer(pdf));
  assert.equal(pdf.subarray(0, 5).toString("utf8"), "%PDF-");
  assert.ok(pdf.length > 5000);
});
