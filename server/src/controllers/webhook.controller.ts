import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { creditOrder, isValidSignature } from "../services/payment.service.js";

// Credits coins even if the buyer closes the tab before the browser confirms
export const razorpayWebhook = async (req: Request, res: Response) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!secret) {
    return res.status(503).json({ success: false, message: "Webhook not configured" });
  }

  // req.body is the raw Buffer: the signature covers the exact bytes sent
  const signature = req.get("x-razorpay-signature") ?? "";

  if (!Buffer.isBuffer(req.body) || !isValidSignature(req.body, signature, secret)) {
    return res.status(400).json({ success: false, message: "Invalid signature" });
  }

  try {
    const event = JSON.parse(req.body.toString("utf8"));
    const payment = event.payload?.payment?.entity;

    if (event.event === "payment.captured" && payment?.order_id) {
      const order = await prisma.tripCoinTransaction.findUnique({
        where: { razorpayOrderId: payment.order_id },
      });

      if (order && payment.amount === order.paymentAmount && payment.currency === "INR") {
        await creditOrder(payment.order_id, payment.id);
      }
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    // A non-2xx reply makes Razorpay retry later
    console.error("Webhook error:", error);
    return res.status(500).json({ success: false });
  }
};
