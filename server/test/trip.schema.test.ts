import { test } from "node:test";
import assert from "node:assert/strict";
import { tripInputSchema } from "../src/schemas/trip.schema.js";

const day = (offset: number) =>
  new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const trip = {
  origin: "Delhi",
  destination: "Goa",
  startDate: day(10),
  endDate: day(14),
  travellers: 2,
  budget: 40000,
  style: "Comfortable",
  interests: ["Beaches"],
};

const accepts = (change: object) =>
  tripInputSchema.safeParse({ ...trip, ...change }).success;

test("accepts a normal trip", () => {
  assert.equal(accepts({}), true);
});

test("limits trips to 10 days, which bounds AI cost", () => {
  assert.equal(accepts({ endDate: day(19) }), true);
  assert.equal(accepts({ endDate: day(20) }), false);
});

test("rejects dates that are in the past or out of order", () => {
  assert.equal(accepts({ startDate: day(-5), endDate: day(-3) }), false);
  assert.equal(accepts({ endDate: day(9) }), false);
});

test("bounds the free-text fields that reach the prompt", () => {
  assert.equal(accepts({ notes: "a".repeat(501) }), false);
  assert.equal(accepts({ destination: "a".repeat(81) }), false);
  assert.equal(accepts({ interests: Array(11).fill("Food") }), false);
});
