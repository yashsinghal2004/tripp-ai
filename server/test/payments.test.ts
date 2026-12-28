import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

// Signature checks need no database; crediting does (see coins.test.ts)
const url = process.env.TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgresql://unused:unused@127.0.0.1:1/unused";

const { isValidSignature, creditOrder } = await import("../src/services/payment.service.js");
const { prisma } = await import("../src/config/prisma.js");

test("accepts only the correct signature", () => {
  const signature = crypto.createHmac("sha256", "secret").update("body").digest("hex");

  assert.equal(isValidSignature("body", signature, "secret"), true);
  assert.equal(isValidSignature("tampered", signature, "secret"), false);
  assert.equal(isValidSignature("body", signature, "other"), false);
  assert.equal(isValidSignature("body", "not-hex", "secret"), false);
});

test(
  "a paid order is credited once, however many times it is reported",
  { skip: !url && "TEST_DATABASE_URL is not set" },
  async () => {
    const id = `pay-${Date.now()}`;
    await prisma.user.create({
      data: { id, firebaseUid: id, email: `${id}@example.test`, tripCoins: 0 },
    });
    await prisma.tripCoinTransaction.create({
      data: {
        userId: id,
        amount: 100,
        type: "CREDIT",
        description: "Purchase",
        paymentAmount: 4900,
        razorpayOrderId: `order_${id}`,
        paymentStatus: "PENDING",
      },
    });

    try {
      // Browser callback and webhook arriving together
      const results = await Promise.all(
        Array.from({ length: 5 }, () => creditOrder(`order_${id}`, `pay_${id}`))
      );
      const user = await prisma.user.findUniqueOrThrow({ where: { id } });

      assert.equal(results.filter(Boolean).length, 1);
      assert.equal(user.tripCoins, 100);
    } finally {
      await prisma.user.delete({ where: { id } });
      await prisma.$disconnect();
    }
  }
);
