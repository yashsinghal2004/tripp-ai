import { prisma } from "../config/prisma.js";

export const TRIP_COST = 50;

// Custom error for insufficient coins
export class InsufficientCoinsError extends Error {
    constructor() {
        super("Insufficient Trip Coins. Please buy more coins.");
        this.name = "InsufficientCoinsError";
    }
}

// Take the coins before the AI pipeline runs. The balance check and the
// deduction are one statement, so parallel requests cannot spend the same coins.
export const reserveTripCoins = async (userId: string) => {

    const deduction = await prisma.user.updateMany({
        where: { id: userId, tripCoins: { gte: TRIP_COST } },
        data: { tripCoins: { decrement: TRIP_COST } }
    });

    if (deduction.count === 0) {
        throw new InsufficientCoinsError();
    }
};

// Give reserved coins back when generation fails
export const refundTripCoins = async (userId: string) => {

    await prisma.user.update({
        where: { id: userId },
        data: { tripCoins: { increment: TRIP_COST } }
    });
};

// Get user's transaction history
export const getCoinTransactions = async (userId: string) => {

    return await prisma.tripCoinTransaction.findMany({
        where: { userId },
        orderBy: {
            createdAt: "desc"
        }
    });

};