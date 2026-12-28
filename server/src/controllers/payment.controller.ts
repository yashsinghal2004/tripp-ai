import type { Request, Response } from "express";
import { razorpay } from "../config/razorpay.js";
import { prisma } from "../config/prisma.js";
import crypto from "node:crypto";

// Coin packages
const COIN_PACKAGES = [
  { coins: 100, price: 4900 },
  { coins: 500, price: 19900 },
  { coins: 1000, price: 34900 },
];

// Create Razorpay Order
export const createOrder = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const { coins } = req.body;

    // Find selected coin package
    const selectedPackage = COIN_PACKAGES.find(
      (pack) => pack.coins === coins
    );

    if (!selectedPackage) {
      return res.status(400).json({
        success: false,
        message: "Invalid coin package",
      });
    }

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: selectedPackage.price,
      currency: "INR",
    });

    // Save pending transaction
    await prisma.tripCoinTransaction.create({
      data: {
        userId: req.user.id,
        amount: selectedPackage.coins,
        type: "CREDIT",
        description: `Purchase ${selectedPackage.coins} Trip Coins`,
        paymentAmount: selectedPackage.price,
        razorpayOrderId: order.id,
        paymentStatus: "PENDING",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        coins: selectedPackage.coins,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });

  } catch (error) {
    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create payment order",
    });
  }
};


// Verify Razorpay Payment
export const verifyPayment = async (
  req: Request,
  res: Response
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const userId = req.user.id;

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    // Validate payment details
    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment details",
      });
    }

    // Find user's payment transaction
    const transaction = await prisma.tripCoinTransaction.findFirst({
      where: {
        razorpayOrderId: razorpay_order_id,
        userId,
        type: "CREDIT",
      },
    });

    if (!transaction || !transaction.razorpayOrderId) {
      return res.status(404).json({
        success: false,
        message: "Payment transaction not found",
      });
    }

    // Generate expected signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(
        `${transaction.razorpayOrderId}|${razorpay_payment_id}`
      )
      .digest("hex");

    // Verify signature securely
    const isValidSignature = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "hex"),
      Buffer.from(razorpay_signature, "hex")
    );

    if (!isValidSignature) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Check actual payment from Razorpay
    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    // Validate order, amount and currency
    if (
      payment.order_id !== transaction.razorpayOrderId ||
      Number(payment.amount) !== transaction.paymentAmount ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details do not match",
      });
    }

    // Only credit coins for captured payments
    if (payment.status !== "captured") {
      return res.status(400).json({
        success: false,
        message: "Payment has not been captured yet",
      });
    }

    // Update payment status and credit coins together
    const user = await prisma.$transaction(async (tx) => {

      // Mark transaction as successful
      const updated = await tx.tripCoinTransaction.updateMany({
        where: {
          id: transaction.id,
          paymentStatus: "PENDING",
        },
        data: {
          razorpayPaymentId: razorpay_payment_id,
          paymentStatus: "SUCCESS",
          description: `Purchased ${transaction.amount} Trip Coins`,
        },
      });

      // Credit coins only once
      if (updated.count === 1) {
        return await tx.user.update({
          where: {
            id: userId,
          },
          data: {
            tripCoins: {
              increment: transaction.amount,
            },
          },
          select: {
            tripCoins: true,
          },
        });
      }

      // Check if payment was already processed
      const existing = await tx.tripCoinTransaction.findUniqueOrThrow({
        where: {
          id: transaction.id,
        },
      });

      if (
        existing.paymentStatus !== "SUCCESS" ||
        existing.razorpayPaymentId !== razorpay_payment_id
      ) {
        throw new Error("Payment cannot be processed");
      }

      // Return existing balance without crediting again
      return await tx.user.findUniqueOrThrow({
        where: {
          id: userId,
        },
        select: {
          tripCoins: true,
        },
      });

    }, {
      maxWait: 15000,
      timeout: 20000,
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      tripCoins: user.tripCoins,
    });

  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify payment",
    });
  }
};