import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeEmailHtml,
  isSendRecoveryDue,
  overdueNote,
  retryDelayMinutes,
  shouldMarkLate,
} from "../lib/delivery";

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
