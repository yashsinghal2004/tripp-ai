/*
  Warnings:

  - A unique constraint covering the columns `[razorpayOrderId]` on the table `TripCoinTransaction` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[razorpayPaymentId]` on the table `TripCoinTransaction` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED');

-- AlterTable
ALTER TABLE "TripCoinTransaction" ADD COLUMN     "paymentAmount" INTEGER,
ADD COLUMN     "paymentStatus" "PaymentStatus",
ADD COLUMN     "razorpayOrderId" TEXT,
ADD COLUMN     "razorpayPaymentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "TripCoinTransaction_razorpayOrderId_key" ON "TripCoinTransaction"("razorpayOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "TripCoinTransaction_razorpayPaymentId_key" ON "TripCoinTransaction"("razorpayPaymentId");

-- CreateIndex
CREATE INDEX "TripCoinTransaction_userId_createdAt_idx" ON "TripCoinTransaction"("userId", "createdAt");
