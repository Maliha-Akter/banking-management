"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Download,
  Eye,
  X,
  RefreshCw,
  ClipboardCheck,
  XCircle,
  FileDown,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import { downloadTransactionReceiptPdf } from "@/lib/pdfExport";
import {
  useGetAdminRequestsQuery,
  useGetAdminUsersQuery,
  useGetAdminTransactionsQuery,
  useReviewRequestMutation,
  useFlagTransactionMutation,
  type AdminUserRecord,
  type DepositWithdrawRequestRecord,
  type AdminTransactionRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function AdminTransactionsPage() {
  const [activeTab, setActiveTab] = useState<"approvals" | "ledger">("approvals");

  // Approvals State
  const [reviewTarget, setReviewTarget] =
    useState<DepositWithdrawRequestRecord | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  // Ledger Filter State
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [detailTx, setDetailTx] = useState<AdminTransactionRecord | null>(null);
  const [flagTarget, setFlagTarget] = useState<AdminTransactionRecord | null>(null);
  const [flagReason, setFlagReason] = useState("");

  // Confirmation Dialog
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
    action: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const {
    data: requests = [],
    isLoading: isLoadingReqs,
    isFetching: isFetchingReqs,
    refetch: refetchRequests,
  } = useGetAdminRequestsQuery();

  const { data: customers = [] } = useGetAdminUsersQuery();

  const {
    data: txResponse,
    isLoading,
    isFetching: isFetchingTx,
    refetch: refetchTransactions,
  } = useGetAdminTransactionsQuery({
    page,
    limit: 12,
    search: debouncedSearch,
    type,
    status,
    startDate,
    endDate,
    isSuspicious: suspiciousOnly,
  });

  const [reviewRequest, { isLoading: isDeciding }] = useReviewRequestMutation();
  const [flagTransaction, { isLoading: isSavingFlag }] = useFlagTransactionMutation();

  const transactions = txResponse?.data || [];
  const totalPages = txResponse?.pagination?.totalPages || 1;
  const totalItems = txResponse?.pagination?.totalItems || 0;

  const customerMap = useMemo(() => {
    const map = new Map<string, AdminUserRecord>();
    customers.forEach((c) => map.set(c._id, c));
    return map;
  }, [customers]);

  const handleDownloadReceipt = (tx: AdminTransactionRecord) => {
    downloadTransactionReceiptPdf({
      transactionId: tx.transactionId,
      type: tx.type,
      amount: tx.amount,
      fee: tx.fee,
      status: tx.status,
      description: tx.description,
      senderAccountNumber: tx.senderAccountNumber,
      receiverAccountNumber: tx.receiverAccountNumber,
      createdAt: tx.createdAt,
    });
    toast.success("Transaction receipt PDF downloaded.");
  };

  const requestAdminDecision = (decision: "Approved" | "Rejected") => {
    if (!reviewTarget) return;
    const custName = customerMap.get(reviewTarget.userId)?.name || "Customer";

    setConfirmState({
      title: `${decision === "Approved" ? "Approve" : "Reject"} ${
        reviewTarget.type
      } Request?`,
      description:
        decision === "Approved"
          ? `Approve ${reviewTarget.type.toLowerCase()} of ${formatCurrency(
              reviewTarget.amount
            )} for ${custName} (Account #${
              reviewTarget.accountNumber
            })? Balance will update immediately.`
          : `Reject ${reviewTarget.type.toLowerCase()} request of ${formatCurrency(
              reviewTarget.amount
            )} for ${custName}?`,
      confirmLabel:
        decision === "Approved" ? "Approve & Update Balance" : "Reject Request",
      tone: decision === "Approved" ? "primary" : "danger",
      action: async () => {
        try {
          await reviewRequest({
            requestId: reviewTarget._id,
            decision,
            reviewNote:
              reviewNote.trim() ||
              (decision === "Approved"
                ? "Approved by Administrator."
                : "Rejected by Administrator."),
          }).unwrap();

          toast.success(
            decision === "Approved"
              ? `${reviewTarget.type} approved and balance updated.`
              : `${reviewTarget.type} request rejected.`
          );
          setReviewTarget(null);
          setReviewNote("");
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Failed to process decision.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const requestSubmitFlag = (isSuspicious: boolean) => {
    if (!flagTarget) return;

    setConfirmState({
      title: isSuspicious
        ? "Flag Transaction as Suspicious?"
        : "Clear Suspicious Flag?",
      description: isSuspicious
        ? `Mark transaction ${flagTarget.transactionId} (${formatCurrency(
            flagTarget.amount
          )}) as suspicious for compliance audit?`
        : `Clear the suspicious alert on transaction ${flagTarget.transactionId}?`,
      confirmLabel: isSuspicious ? "Flag Suspicious" : "Mark as Cleared",
      tone: isSuspicious ? "danger" : "primary",
      action: async () => {
        try {
          const res = await flagTransaction({
            transactionId: flagTarget._id,
            isSuspicious,
            suspiciousReason: isSuspicious
              ? flagReason.trim() || "Flagged by Administrator"
              : "",
          }).unwrap();

          toast.success(res.message || "Transaction audit updated.");
          setFlagTarget(null);
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Could not update flag.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const handleExportCsv = () => {
    if (!transactions.length) {
      toast.info("No transactions on the current view to export.");
      return;
    }
    const headers = [
      "Transaction ID",
      "Type",
      "Amount",
      "Fee",
      "Status",
      "Sender Account",
      "Receiver Account",
      "Suspicious",
      "Date",
    ];
    const rows = transactions.map((t) => [
      t.transactionId,
      t.type,
      t.amount.toFixed(2),
      (t.fee || 0).toFixed(2),
      t.status,
      t.senderAccountNumber || "",
      t.receiverAccountNumber || "",
      t.isSuspicious ? "Yes" : "No",
      new Date(t.createdAt).toISOString(),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `finova-transactions-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const awaitingApprovalCount = requests.filter((r) =>
    ["Pending", "Under Review"].includes(r.status)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Approvals &amp; Global Transaction Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Approve or reject deposit/withdrawal requests and audit system-wide
            transactions ({totalItems} records).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0]"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("approvals")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "approvals"
              ? "bg-[#1B2330] text-white dark:bg-[#88D8BE] dark:text-[#1B2330]"
              : "border border-slate-200 bg-white text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Deposit &amp; Withdrawal Approvals ({awaitingApprovalCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ledger")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "ledger"
              ? "bg-[#1B2330] text-white dark:bg-[#88D8BE] dark:text-[#1B2330]"
              : "border border-slate-200 bg-white text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          Global Transaction Ledger
        </button>
      </div>

      {/* TAB 1: DEPOSIT & WITHDRAWAL FINAL APPROVALS */}
      {activeTab === "approvals" && (
        <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
              Deposit &amp; Withdrawal Approval Queue
            </h2>
            <button
              type="button"
              onClick={() => refetchRequests()}
              disabled={isFetchingReqs}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetchingReqs ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {isLoadingReqs ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
            </div>
          ) : requests.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
              No deposit or withdrawal requests submitted yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Request ID</th>
                    <th className="px-5 py-3.5">Customer &amp; Account</th>
                    <th className="px-5 py-3.5">Type &amp; Amount</th>
                    <th className="px-5 py-3.5">Staff Note</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.map((req) => {
                    const cust = customerMap.get(req.userId);
                    const canDecide = ["Pending", "Under Review"].includes(req.status);
                    return (
                      <tr
                        key={req._id}
                        className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-bold text-[#1B2330] dark:text-slate-100">
                            {req.requestCode || req._id.slice(-6).toUpperCase()}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(req.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-xs">
                          <p className="font-bold text-[#1B2330] dark:text-slate-100">
                            {cust?.name || "Customer"}
                          </p>
                          <p className="font-mono text-slate-500 dark:text-slate-400">
                            #{req.accountNumber}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-xs font-semibold text-[#3C9E82] dark:text-emerald-400">
                            {req.type}
                          </p>
                          <p className="font-extrabold text-[#1B2330] dark:text-slate-100">
                            {formatCurrency(req.amount)}
                          </p>
                        </td>
                        <td className="max-w-[200px] truncate px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                          {req.staffNote || req.description || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                              req.status === "Approved"
                                ? "bg-emerald-50 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                                : req.status === "Rejected"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                                : req.status === "Under Review"
                                ? "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                : "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {canDecide ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewTarget(req);
                                setReviewNote("");
                              }}
                              className="cursor-pointer rounded-full bg-[#88D8BE] px-3.5 py-1.5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0]"
                            >
                              Approve / Reject
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {req.status}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GLOBAL TRANSACTION LEDGER */}
      {activeTab === "ledger" && (
        <>
          <div className="space-y-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search transactions"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Transaction ID, account number, or note..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 pl-10 pr-4 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <select
                aria-label="Filter by transaction type"
                value={type}
                onChange={(e) => {
                  setPage(1);
                  setType(e.target.value);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Types</option>
                <option value="Deposit">Deposit</option>
                <option value="Withdrawal">Withdrawal</option>
                <option value="Fund Transfer">Fund Transfer</option>
                <option value="Loan Disbursement">Loan Disbursement</option>
                <option value="Loan Repayment">Loan Repayment</option>
              </select>

              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => {
                  setPage(1);
                  setStatus(e.target.value);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
                <option value="Reversed">Reversed</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="Start date"
                  value={startDate}
                  onChange={(e) => {
                    setPage(1);
                    setStartDate(e.target.value);
                  }}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={endDate}
                  onChange={(e) => {
                    setPage(1);
                    setEndDate(e.target.value);
                  }}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />

                <label className="ml-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  <input
                    type="checkbox"
                    checked={suspiciousOnly}
                    onChange={(e) => {
                      setPage(1);
                      setSuspiciousOnly(e.target.checked);
                    }}
                    className="accent-rose-600"
                  />
                  Suspicious Flagged Only
                </label>
              </div>

              <button
                type="button"
                onClick={() => refetchTransactions()}
                disabled={isFetchingTx}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isFetchingTx ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                No matching transactions found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">Reference</th>
                      <th className="px-5 py-3.5">Type &amp; Flow</th>
                      <th className="px-5 py-3.5">Amount &amp; Fee</th>
                      <th className="px-5 py-3.5">Audit Flag</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {transactions.map((tx) => (
                      <tr
                        key={tx._id}
                        className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-bold text-[#1B2330] dark:text-slate-100">
                            {tx.transactionId}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(tx.createdAt).toLocaleString()}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                            {tx.type}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {tx.senderAccountNumber
                              ? `${tx.senderAccountNumber} → `
                              : ""}
                            {tx.receiverAccountNumber || "Bank Ledger"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-extrabold text-[#1B2330] dark:text-slate-100">
                            {formatCurrency(tx.amount)}
                          </p>
                          {tx.fee > 0 && (
                            <p className="text-[11px] text-slate-400">
                              Fee: {formatCurrency(tx.fee)}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {tx.isSuspicious ? (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Suspicious
                              </span>
                              {tx.suspiciousReason && (
                                <p className="mt-1 max-w-[200px] truncate text-[11px] text-rose-600 dark:text-rose-400">
                                  {tx.suspiciousReason}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#5EBFA2]" />
                              Cleared
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleDownloadReceipt(tx)}
                              title="Download Receipt PDF"
                              aria-label={`Download receipt PDF for ${tx.transactionId}`}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <FileDown className="h-3.5 w-3.5 text-[#3C9E82]" />
                              PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => setDetailTx(tx)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#3C9E82]" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFlagTarget(tx);
                                setFlagReason(tx.suspiciousReason || "");
                              }}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                                tx.isSuspicious
                                  ? "border border-emerald-200 bg-emerald-50 text-[#3C9E82] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                              }`}
                            >
                              <Flag className="h-3.5 w-3.5" />
                              {tx.isSuspicious ? "Resolve" : "Flag"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Page {page} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-[#1B2330] hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-[#1B2330] hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Admin Approve / Reject Request Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Final {reviewTarget.type} Approval
              </h2>
              <button
                type="button"
                aria-label="Close approval modal"
                onClick={() => setReviewTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="space-y-1 rounded-2xl bg-[#EFF6F3]/70 p-4 dark:bg-slate-800/70">
                <p className="font-mono font-bold text-[#3C9E82] dark:text-emerald-400">
                  {reviewTarget.requestCode || reviewTarget._id}
                </p>
                <p className="text-xl font-black text-[#1B2330] dark:text-slate-100">
                  {formatCurrency(reviewTarget.amount)}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Customer: {customerMap.get(reviewTarget.userId)?.name || "Customer"}{" "}
                  · Account #{reviewTarget.accountNumber}
                </p>
                {reviewTarget.staffNote && (
                  <p className="font-semibold text-[#3C9E82] dark:text-emerald-400">
                    Staff Note: {reviewTarget.staffNote}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Admin Decision Note (Optional)
                </label>
                <textarea
                  rows={3}
                  aria-label="Admin decision note"
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Optional approval or rejection reason..."
                  className="w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 p-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeciding}
                  onClick={() => requestAdminDecision("Rejected")}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={isDeciding}
                  onClick={() => requestAdminDecision("Approved")}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {detailTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Transaction Audit Receipt
              </h2>
              <button
                type="button"
                aria-label="Close detail modal"
                onClick={() => setDetailTx(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 p-6 text-xs">
              <div className="rounded-2xl bg-[#EFF6F3]/70 p-4 dark:bg-slate-800/70">
                <p className="text-slate-500 dark:text-slate-400">
                  Transaction Reference
                </p>
                <p className="mt-0.5 font-mono text-sm font-extrabold text-[#1B2330] dark:text-slate-100">
                  {detailTx.transactionId}
                </p>
                <p className="mt-2 text-2xl font-black text-[#3C9E82] dark:text-emerald-400">
                  {formatCurrency(detailTx.amount)}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Type</span>
                  <span className="font-bold text-[#1B2330] dark:text-slate-100">
                    {detailTx.type}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Status</span>
                  <span className="font-bold text-[#1B2330] dark:text-slate-100">
                    {detailTx.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Sender Account
                  </span>
                  <span className="font-mono font-semibold text-[#1B2330] dark:text-slate-100">
                    {detailTx.senderAccountNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Receiver Account
                  </span>
                  <span className="font-mono font-semibold text-[#1B2330] dark:text-slate-100">
                    {detailTx.receiverAccountNumber || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Timestamp
                  </span>
                  <span className="text-[#1B2330] dark:text-slate-200">
                    {new Date(detailTx.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="pt-1">
                  <span className="text-slate-500 dark:text-slate-400">
                    Description:
                  </span>
                  <p className="mt-0.5 font-medium text-[#1B2330] dark:text-slate-100">
                    {detailTx.description}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(detailTx)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0]"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Receipt PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Flag / Resolve Modal */}
      {flagTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                {flagTarget.isSuspicious
                  ? "Resolve Suspicious Flag"
                  : "Flag Transaction"}
              </h2>
              <button
                type="button"
                aria-label="Close flag modal"
                onClick={() => setFlagTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <p className="font-mono text-xs font-bold text-[#1B2330] dark:text-slate-100">
                {flagTarget.transactionId} · {formatCurrency(flagTarget.amount)}
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Audit Reason / Note
                </label>
                <textarea
                  rows={3}
                  aria-label="Compliance audit reason"
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Enter compliance reason..."
                  className="w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 p-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2">
                {flagTarget.isSuspicious && (
                  <button
                    type="button"
                    disabled={isSavingFlag}
                    onClick={() => requestSubmitFlag(false)}
                    className="h-10 cursor-pointer rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                  >
                    Mark as Cleared
                  </button>
                )}
                <button
                  type="button"
                  disabled={isSavingFlag}
                  onClick={() => requestSubmitFlag(true)}
                  className="h-10 cursor-pointer rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  Keep / Flag Suspicious
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        tone={confirmState?.tone || "primary"}
        loading={isDeciding || isSavingFlag}
        onConfirm={() => {
          confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}