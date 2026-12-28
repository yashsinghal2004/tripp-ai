import { test } from "node:test";
import assert from "node:assert/strict";
import { accommodationPerNight } from "../src/services/budget.math.js";

test("books one room for every two travellers", () => {
  assert.equal(accommodationPerNight(2500, 4, "Comfortable"), 5000);
  assert.equal(accommodationPerNight(2500, 5, "Comfortable"), 7500);
  assert.equal(accommodationPerNight(2500, 1, "Comfortable"), 2500);
});

test("does not accept an unrealistically low room rate from the model", () => {
  assert.equal(accommodationPerNight(300, 2, "Luxury"), 4000);
  assert.equal(accommodationPerNight(0, 2, "Budget"), 600);
});
