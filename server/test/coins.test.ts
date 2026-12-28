import { test } from "node:test";
import assert from "node:assert/strict";

// Integration test: needs a throwaway Postgres with the migrations applied.
// It reads TEST_DATABASE_URL so it can never run against your real database by accident.
const url = process.env.TEST_DATABASE_URL;

test(
  "parallel generations cannot spend the same coins",
  { skip: !url && "TEST_DATABASE_URL is not set" },
  async () => {
    process.env.DATABASE_URL = url;
    const { prisma } = await import("../src/config/prisma.js");
    const { reserveTripCoins, refundTripCoins, InsufficientCoinsError } =
      await import("../src/services/coin.service.js");

    const id = `test-${Date.now()}`;
    await prisma.user.create({
      data: { id, firebaseUid: id, email: `${id}@example.test`, tripCoins: 150 },
    });

    const balance = async () =>
      (await prisma.user.findUniqueOrThrow({ where: { id } })).tripCoins;

    try {
      const results = await Promise.allSettled(
        Array.from({ length: 10 }, () => reserveTripCoins(id))
      );

      const rejected = results.filter((r) => r.status === "rejected");
      assert.equal(results.length - rejected.length, 3);
      assert.ok(rejected.every((r) => r.reason instanceof InsufficientCoinsError));
      assert.equal(await balance(), 0);

      await refundTripCoins(id);
      assert.equal(await balance(), 50);
    } finally {
      await prisma.user.delete({ where: { id } });
      await prisma.$disconnect();
    }
  }
);
