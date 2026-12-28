import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";

// Razorpay signs both checkout responses and webhooks with HMAC-SHA256
export const isValidSignature = (
  payload: string | Buffer,
  signature: string,
  secret: string
) => {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;

  const expected = crypto.createHmac("sha256", secret).update(payload).digest();

  return crypto.timingSafeEqual(expected, Buffer.from(signature, "hex"));
};

// Credit a paid order exactly once. The browser callback and the webhook both
// call this, in either order. Returns false if it was already credited.
export const creditOrder = async (orderId: string, paymentId: string) => {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.tripCoinTransaction.updateMany({
      where: { razorpayOrderId: orderId, paymentStatus: "PENDING" },
      data: { razorpayPaymentId: paymentId, paymentStatus: "SUCCESS" },
    });

    if (updated.count !== 1) return false;

    const order = await tx.tripCoinTransaction.findUniqueOrThrow({
      where: { razorpayOrderId: orderId },
    });

    await tx.tripCoinTransaction.update({
      where: { id: order.id },
      data: { description: `Purchased ${order.amount} Trip Coins` },
    });

    await tx.user.update({
      where: { id: order.userId },
      data: { tripCoins: { increment: order.amount } },
    });

    return true;
  }, {
    maxWait: 15000,
    timeout: 20000,
  });
};
