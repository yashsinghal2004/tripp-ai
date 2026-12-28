import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { ArrowDownLeft, ArrowUpRight, Loader2 } from "lucide-react";
import { FaCoins } from "react-icons/fa";

import api from "@/lib/axios";
import type { RootState } from "@/redux/store";
import type { CoinTransaction } from "@/types/coins";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TransactionHistory = ({ open, onOpenChange }: Props) => {

  const { user } = useSelector(
    (state: RootState) => state.auth
  );

  const userId = user?.id;

  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch transactions whenever dialog opens
  useEffect(() => {

    if (!open || !userId) return;

    const controller = new AbortController();

    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError("");
        setTransactions([]);

        const response = await api.get<{
          success: boolean;
          transactions: CoinTransaction[];
        }>("/api/coins/history", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setTransactions(response.data.transactions);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          console.error(error);
          setError("Failed to fetch transactions.");
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchTransactions();

    return () => controller.abort();

  }, [open, userId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>

      <DialogContent className="w-[95%] max-w-md rounded-2xl">

        <DialogHeader>
          <DialogTitle>Transaction History</DialogTitle>

          <DialogDescription>
            Track your Trip Coins activity.
          </DialogDescription>
        </DialogHeader>

        {/* Current Balance */}
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">

          <p className="text-sm text-slate-500">
            Available Balance
          </p>

          <div className="mt-2 flex items-center gap-3">

            <FaCoins className="text-2xl text-amber-500" />

            <h2 className="text-3xl font-bold text-slate-900">
              {user?.tripCoins ?? 0}
            </h2>

            <span className="text-sm text-slate-500">
              Trip Coins
            </span>

          </div>

        </div>

        {/* Transactions */}
        <div className="max-h-[350px] space-y-2 overflow-y-auto">

          {/* Loading */}
          {loading && (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <p className="py-8 text-center text-sm text-red-500">
              {error}
            </p>
          )}

          {/* Empty State */}
          {!loading && !error && transactions.length === 0 && (
            <div className="py-10 text-center">

              <FaCoins className="mx-auto mb-3 text-3xl text-slate-300" />

              <p className="text-sm font-medium text-slate-600">
                No transactions yet
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Your Trip Coins activity will appear here.
              </p>

            </div>
          )}

          {/* Transaction List */}
          {!loading && !error && transactions.map((transaction) => {

            const isCredit = transaction.type === "CREDIT";

            const isPending = transaction.paymentStatus === "PENDING";

            const isFailed = transaction.paymentStatus === "FAILED";

            return (
              <div
                key={transaction.id}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
              >

                {/* Transaction Icon */}
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    isCredit
                      ? "bg-green-50 text-green-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {isCredit ? (
                    <ArrowDownLeft size={20} />
                  ) : (
                    <ArrowUpRight size={20} />
                  )}
                </div>

                {/* Transaction Details */}
                <div className="min-w-0 flex-1">

                  <p className="text-sm font-medium text-slate-800">
                    {transaction.description}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(transaction.createdAt).toLocaleDateString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </p>

                  {transaction.paymentAmount !== null && (
                    <p className="mt-1 text-xs text-slate-500">
                      ₹{transaction.paymentAmount / 100}
                    </p>
                  )}

                </div>

                {/* Transaction Amount */}
                <div className="shrink-0 text-right">

                  <p
                    className={`font-semibold ${
                      isPending || isFailed
                        ? "text-slate-400"
                        : isCredit
                          ? "text-green-600"
                          : "text-red-600"
                    }`}
                  >
                    {isPending || isFailed
                      ? transaction.amount
                      : `${isCredit ? "+" : "-"}${transaction.amount}`}
                  </p>

                  {isPending && (
                    <p className="text-xs text-amber-600">
                      Pending
                    </p>
                  )}

                  {isFailed && (
                    <p className="text-xs text-red-500">
                      Failed
                    </p>
                  )}

                </div>

              </div>
            );
          })}

        </div>

      </DialogContent>

    </Dialog>
  );
};

export default TransactionHistory;