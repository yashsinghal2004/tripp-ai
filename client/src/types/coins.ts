export interface CoinTransaction {
  id: string;
  amount: number;
  type: "CREDIT" | "DEBIT";
  description: string;
  paymentAmount: number | null;
  paymentStatus: "PENDING" | "SUCCESS" | "FAILED" | null;
  createdAt: string;
}