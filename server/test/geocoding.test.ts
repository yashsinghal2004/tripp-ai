import test from "node:test";
import assert from "node:assert/strict";
import { townOf } from "../src/tools/geocoding.tool.js";

test("finds the town inside a spot name", () => {
  assert.equal(townOf("Kasol Market"), "kasol");
  assert.equal(townOf("Shimla Bus Stand"), "shimla");
});

test("leaves landmark names alone", () => {
  assert.equal(townOf("Hadimba Devi Temple"), null);
  assert.equal(townOf("Local Market"), null);
});
