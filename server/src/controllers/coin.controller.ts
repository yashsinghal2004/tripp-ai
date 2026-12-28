import type { Request, Response } from "express";
import { getCoinTransactions } from "../services/coin.service.js";

export const getTransactionHistory = async (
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

    // Get logged-in user's transactions
    const transactions = await getCoinTransactions(req.user.id);

    return res.status(200).json({
      success: true,
      transactions,
    });

  } catch (error) {
    console.error("Transaction history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transaction history",
    });
  }
};