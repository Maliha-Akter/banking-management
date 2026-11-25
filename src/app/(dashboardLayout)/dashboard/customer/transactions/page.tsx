"use client";

import React, { useEffect, useState } from "react";
import {
  Search,
  ArrowLeftRight,
  Receipt,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  TransactionRecord,
  useGetTransactionsQuery,
  useGetUserProfileQuery,
} from "@/store/api/finovaApi";
import {
  resetTransactionFilters,
  setTransactionEndDate,
  setTransactionPage,
  setTransactionSearch,
  setTransactionStartDate,
  setTransactionStatus,
  setTransactionType,
} from "@/store/features/transactions/transactionsSlice";
import { downloadTransactionReceiptPdf } from "@/lib/pdfExport";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    val || 0
  );

export default function CustomerTransactionsPage() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((state) => state.transactions.filters);
  const { data: profileRes } = useGetUserProfileQuery();

  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const { data: txRes, isFetching: loading } = useGetTransactionsQuery({
    page: filters.page,
    limit: 10,
    search: debouncedSearch || undefined,
    type: filters.type,
    status: filters.status,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
  });

  const transactions = txRes?.data || [];
  const pagination = txRes?.pagination || {
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  };

  const getAmountDisplay = (tx: TransactionRecord) => {
    const dir =
      tx.direction ||
      (tx.type === "Deposit" || tx.type === "Loan Disbursement"
        ? "credit"
        : "debit");
    if (dir === "credit") {
      return {
        text: `+${formatCurrency(tx.amount)}`,
        colorClass: "text-[#3C9E82]",
      };
    }
    if (dir === "self") {
      return {
        text: `↔ ${formatCurrency(tx.amount)}`,
        colorClass: "text-[#1B2330] dark:text-slate-100",
      };
    }
    return { text: `−${formatCurrency(tx.amount)}`, colorClass: "text-rose-600 dark:text-rose-400" };
  };

  return (
    <div className="space-y-6">
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.1] dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#1B2330] dark:text-slate-100 font-bold">
                  <Receipt className="w-5 h-5 text-[#3C9E82]" />
                  <span>Transaction Receipt</span>
                </div>
                <button
                  type="button"
                  aria-label="Close receipt modal"
                  onClick={() => setSelectedTx(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#1B2330] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 p-4 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedTx.type}</p>
                <p
                  className={`text-2xl font-extrabold tabular-nums mt-0.5 ${
                    getAmountDisplay(selectedTx).colorClass
                  }`}
                >
                  {getAmountDisplay(selectedTx).text}
                </p>
                <span className="inline-block mt-1 text-xs font-bold text-[#3C9E82]">
                  {selectedTx.status}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
                  <span className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                    {selectedTx.transactionId}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Sender Account</span>
                  <span className="font-mono text-[#1B2330] dark:text-slate-100">
                    {selectedTx.senderAccountNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Receiver Account</span>
                  <span className="font-mono text-[#1B2330] dark:text-slate-100">
                    {selectedTx.receiverAccountNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Fee</span>
                  <span className="tabular-nums text-[#1B2330] dark:text-slate-100">
                    ${(selectedTx.fee || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">Date</span>
                  <span className="text-[#1B2330] dark:text-slate-100">
                    {new Date(selectedTx.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 dark:text-slate-400">Description</span>
                  <span className="text-[#1B2330] dark:text-slate-100 text-right max-w-[200px]">
                    {selectedTx.description || "—"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  downloadTransactionReceiptPdf(selectedTx, profileRes?.user?.name)
                }
                className="w-full h-10 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] text-xs font-bold text-[#1B2330] flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download PDF Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100 flex items-center gap-2.5">
          <ArrowLeftRight className="w-6 h-6 text-[#3C9E82]" />
          Transaction History
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Search by transaction ID, filter by type or date, inspect details, and
          download PDF receipts.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search transactions"
              value={filters.search}
              onChange={(e) => dispatch(setTransactionSearch(e.target.value))}
              placeholder="Search Transaction ID, account number, or note..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 pl-9 pr-3 py-2 text-xs text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          <select
            aria-label="Filter by transaction type"
            value={filters.type}
            onChange={(e) => dispatch(setTransactionType(e.target.value))}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          >
            <option value="all">All Types</option>
            <option value="Deposit">Deposit</option>
            <option value="Withdrawal">Withdrawal</option>
            <option value="Fund Transfer">Fund Transfer</option>
            <option value="Loan Disbursement">Loan Disbursement</option>
            <option value="Loan Repayment">Loan Repayment</option>
          </select>

          <select
            aria-label="Filter by transaction status"
            value={filters.status}
            onChange={(e) => dispatch(setTransactionStatus(e.target.value))}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          >
            <option value="all">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
            <option value="Reversed">Reversed</option>
          </select>

          <button
            type="button"
            onClick={() => dispatch(resetTransactionFilters())}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#EFF6F3] dark:hover:bg-slate-800 hover:text-[#1B2330] dark:hover:text-white transition cursor-pointer"
          >
            Reset Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Date Range:</span>
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => dispatch(setTransactionStartDate(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            aria-label="End date"
            value={filters.endDate}
            onChange={(e) => dispatch(setTransactionEndDate(e.target.value))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          />
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 overflow-x-auto">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading transactions...
          </p>
        ) : transactions.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions matched your filters.
          </p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-[#EFF6F3]/40 dark:bg-slate-800/50">
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Transaction ID</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Account / Note</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {transactions.map((tx) => {
                const amountDisplay = getAmountDisplay(tx);
                return (
                  <tr key={tx._id} className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                      {tx.transactionId}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200 font-semibold">
                      {tx.type}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 max-w-[220px] truncate">
                      {tx.type === "Fund Transfer" &&
                      tx.senderAccountNumber &&
                      tx.receiverAccountNumber
                        ? `${tx.senderAccountNumber} → ${tx.receiverAccountNumber}`
                        : tx.description || "—"}
                    </td>
                    <td
                      className={`px-5 py-3.5 font-extrabold tabular-nums whitespace-nowrap ${amountDisplay.colorClass}`}
                    >
                      {amountDisplay.text}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-bold ${
                          tx.status === "Completed"
                            ? "text-[#3C9E82]"
                            : tx.status === "Pending"
                            ? "text-[#D49B1A]"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFF6F3] dark:bg-slate-800 hover:bg-[#88D8BE] dark:hover:bg-[#3C9E82] text-[#1B2330] dark:text-slate-100 font-semibold transition cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} (
            {pagination.totalItems} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={filters.page <= 1}
              onClick={() =>
                dispatch(setTransactionPage(Math.max(1, filters.page - 1)))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={filters.page >= pagination.totalPages}
              onClick={() => dispatch(setTransactionPage(filters.page + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}