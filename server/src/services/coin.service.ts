import { prisma } from "../config/prisma.js";

export const TRIP_COST = 50;

// Custom error for insufficient coins
export class InsufficientCoinsError extends Error {
    constructor() {
        super("Insufficient Trip Coins. Please buy more coins.");
        this.name = "InsufficientCoinsError";
    }
}

// Check user balance before AI generation
export const checkTripCoins = async (userId: string) => {

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { tripCoins: true }
    });

    if (!user || user.tripCoins < TRIP_COST) {
        throw new InsufficientCoinsError();
    }

    return user.tripCoins;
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