import assert from "node:assert/strict";
import test from "node:test";
import { deliveryDateAtNine, isValidFutureDate } from "../lib/schedule";

test("validates tomorrow through fifty years", () => {
  const now = new Date(2026, 11, 13);
  assert.equal(isValidFutureDate("2026-12-14", now), true);
  assert.equal(isValidFutureDate("2026-12-13", now), false);
  assert.equal(isValidFutureDate("2076-12-13", now), true);
  assert.equal(isValidFutureDate("2077-12-13", now), false);
});

test("schedules at 9 AM in UTC", () => {
  const result = deliveryDateAtNine("2027-01-15", "UTC");
  assert.equal(result.toISOString(), "2027-01-15T09:00:00.000Z");
});

test("rejects malformed dates", () => {
  assert.equal(isValidFutureDate("2027-02-30"), false);
});
