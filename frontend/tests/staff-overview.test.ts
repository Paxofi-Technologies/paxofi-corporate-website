import assert from "node:assert/strict";
import { test } from "node:test";
import { daylight, greeting, initials, niceStep, plural } from "../lib/staff-overview";

test("initials come from the first and last names", () => {
  assert.equal(initials("Ada Lovelace"), "AL");
  assert.equal(initials("  mary  ann   evans "), "ME");
  assert.equal(initials("Plato"), "P");
  assert.equal(initials(""), "?");
});

test("the greeting and the city's light follow the hour", () => {
  assert.deepEqual([3, 5, 11, 12, 16, 17, 23].map(greeting), ["Good evening", "Good morning", "Good morning", "Good afternoon", "Good afternoon", "Good evening", "Good evening"]);
  for (let hour = 0; hour < 24; hour++) assert.ok(daylight(hour) >= 0 && daylight(hour) <= 1);
  assert.ok(daylight(12) > daylight(6) && daylight(6) > daylight(23));
});

test("chart steps are round and never zero", () => {
  assert.deepEqual([0, 1, 9, 188, 4200].map(niceStep), [1, 1, 5, 50, 2000]);
  assert.equal(plural(1, "enquiry", "enquiries"), "enquiry");
  assert.equal(plural(0, "enquiry", "enquiries"), "enquiries");
});
