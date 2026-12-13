import assert from "node:assert/strict";
import test from "node:test";
import { overdueNote, retryDelayMinutes, shouldMarkLate } from "../lib/delivery";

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
