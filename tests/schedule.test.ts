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

test("schedules 9 AM across leap-day and year-end boundaries", () => {
  assert.equal(
    deliveryDateAtNine("2028-02-29", "UTC").toISOString(),
    "2028-02-29T09:00:00.000Z",
  );
  assert.equal(
    deliveryDateAtNine("2027-01-01", "UTC").toISOString(),
    "2027-01-01T09:00:00.000Z",
  );
});

test("applies daylight-saving offsets when scheduling US deliveries", () => {
  assert.equal(
    deliveryDateAtNine("2027-01-15", "America/New_York").toISOString(),
    "2027-01-15T14:00:00.000Z",
  );
  assert.equal(
    deliveryDateAtNine("2027-07-15", "America/New_York").toISOString(),
    "2027-07-15T13:00:00.000Z",
  );
});
