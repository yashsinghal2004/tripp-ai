import { test } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { csrfProtection } from "../src/middleware/csrfProtection.js";

const run = (method: string, origin?: string) => {
  let status = 200;
  let passed = false;
  const res = {
    status(code: number) {
      status = code;
      return this;
    },
    json() {
      return this;
    },
  };

  csrfProtection(
    { method, headers: { origin } } as unknown as Request,
    res as unknown as Response,
    () => {
      passed = true;
    }
  );

  return { status, passed };
};

const trusted = process.env.CLIENT_URL || "http://localhost:5173";

test("lets safe methods through", () => {
  assert.equal(run("GET").passed, true);
});

test("allows writes from the trusted origin", () => {
  assert.equal(run("POST", trusted).passed, true);
});

test("blocks writes from other or missing origins", () => {
  assert.deepEqual(run("POST", "https://evil.example"), { status: 403, passed: false });
  assert.deepEqual(run("DELETE"), { status: 403, passed: false });
});
