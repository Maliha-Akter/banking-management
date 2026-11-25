"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  X,
  RefreshCw,
  ClipboardCheck,
  Send,
  XCircle,
  Eye,
  FileDown,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import { downloadTransactionReceiptPdf } from "@/lib/pdfExport";
import {
  useGetAdminRequestsQuery,
  useGetAdminUsersQuery,
  useGetAdminAccountsQuery,
  useGetAdminTransactionsQuery,
  useStaffReviewRequestMutation,
  useReviewRequestMutation,
  useFlagTransactionMutation,
  type AdminTransactionRecord,
  type DepositWithdrawRequestRecord,
  type AdminUserRecord,
  type BankAccountRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function StaffTransactionsPage() {
  const [activeTab, setActiveTab] = useState<"requests" | "ledger">("requests");

  // Requests Filter & Modal State
  const [reqStatusFilter, setReqStatusFilter] = useState<
    "all" | "Pending" | "Under Review" | "Approved" | "Rejected"
  >("all");
  const [reqTypeFilter, setReqTypeFilter] = useState<
    "all" | "Deposit" | "Withdrawal"
  >("all");
  const [selectedRequest, setSelectedRequest] =
    useState<DepositWithdrawRequestRecord | null>(null);
  const [staffNote, setStaffNote] = useState("");
  const [pendingRequestAction, setPendingRequestAction] = useState<
    "forward" | "reject" | null
  >(null);

  // Ledger Filter & Pagination State
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [page, setPage] = useState(1);

  // Detail & Flag Modals
  const [detailTarget, setDetailTarget] =
    useState<AdminTransactionRecord | null>(null);
  const [flagTarget, setFlagTarget] =
    useState<AdminTransactionRecord | null>(null);
  const [flagReason, setFlagReason] = useState("");
  const [pendingFlagAction, setPendingFlagAction] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: requests = [],
    isLoading: isLoadingRequests,
    isFetching: isFetchingRequests,
    refetch: refetchRequests,
  } = useGetAdminRequestsQuery();

  const {
    data: customers = [],
    isFetching: isFetchingUsers,
    refetch: refetchUsers,
  } = useGetAdminUsersQuery();

  const {
    data: accounts = [],
    isFetching: isFetchingAccounts,
    refetch: refetchAccounts,
  } = useGetAdminAccountsQuery();

  const {
    data: transactionsRes,
    isLoading: isLoadingTransactions,
    isFetching: isFetchingTransactions,
    refetch: refetchTransactions,
  } = useGetAdminTransactionsQuery({
    page,
    limit: 10,
    search: debouncedSearch || undefined,
    type: type !== "all" ? type : undefined,
    status: status !== "all" ? status : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    isSuspicious: suspiciousOnly ? true : undefined,
  });

  const [staffReviewRequest, { isLoading: isForwarding }] =
    useStaffReviewRequestMutation();
  const [reviewRequest, { isLoading: isRejecting }] =
    useReviewRequestMutation();
  const [flagTransaction, { isLoading: isFlagging }] =
    useFlagTransactionMutation();

  const isProcessingReq = isForwarding || isRejecting;
  const isRefreshingRequests =
    isFetchingRequests || isFetchingUsers || isFetchingAccounts;

  const transactions = transactionsRes?.data || [];
  const totalPages = transactionsRes?.pagination?.totalPages || 1;
  const totalItems = transactionsRes?.pagination?.totalItems || 0;

  const customerMap = useMemo(() => {
    const map = new Map<string, AdminUserRecord>();
    customers.forEach((c) => map.set(c._id, c));
    return map;
  }, [customers]);

  const accountMap = useMemo(() => {
    const map = new Map<string, BankAccountRecord>();
    accounts.forEach((a) => map.set(a._id, a));
    return map;
  }, [accounts]);

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (reqStatusFilter !== "all" && req.status !== reqStatusFilter)
        return false;
      if (reqTypeFilter !== "all" && req.type !== reqTypeFilter) return false;
      return true;
    });
  }, [requests, reqStatusFilter, reqTypeFilter]);

  const handleRefreshRequests = () => {
    refetchRequests();
    refetchUsers();
    refetchAccounts();
  };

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

  const handleConfirmRequestAction = async () => {
    if (!selectedRequest || !pendingRequestAction) return;

    try {
      if (pendingRequestAction === "forward") {
        const res = await staffReviewRequest({
          requestId: selectedRequest._id,
          staffNote: staffNote.trim() || "Verified by Bank Staff.",
          forwardToAdmin: true,
        }).unwrap();
        toast.success(
          res.message || "Forwarded to Admin for final approval."
        );
      } else {
        await reviewRequest({
          requestId: selectedRequest._id,
          decision: "Rejected",
          reviewNote: staffNote.trim() || "Rejected during Staff review.",
        }).unwrap();
        toast.success("Request rejected.");
      }

      setPendingRequestAction(null);
      setSelectedRequest(null);
      setStaffNote("");
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Action failed."
      );
    }
  };

  const handleOpenFlagModal = (tx: AdminTransactionRecord) => {
    setFlagTarget(tx);
    setFlagReason(tx.suspiciousReason || "");
  };

  const handleConfirmSubmitFlag = async () => {
    if (!flagTarget || pendingFlagAction === null) return;
    const isSuspicious = pendingFlagAction;

    try {
      const res = await flagTransaction({
        transactionId: flagTarget._id,
        isSuspicious,
        suspiciousReason: isSuspicious
          ? flagReason.trim() || "Flagged by Bank Staff for Admin review"
          : "",
      }).unwrap();

      toast.success(res.message || "Transaction updated.");
      setPendingFlagAction(null);
      setFlagTarget(null);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Could not update flag."
      );
    }
  };

  const pendingActionCount = requests.filter(
    (r) => r.status === "Pending"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Transaction Management &amp; Pending Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review deposit/withdrawal requests, forward verified requests to
            Admin, and monitor or flag ledger transactions.
          </p>
        </div>
        <div className="rounded-xl border border-[#1B2330]/[0.08] bg-white px-4 py-2 text-xs font-bold text-[#1B2330] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
          Pending Review: {pendingActionCount} · Ledger: {totalItems}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("requests")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === "requests"
              ? "bg-[#1B2330] text-white dark:bg-[#88D8BE] dark:text-[#1B2330]"
              : "border border-slate-200 bg-white text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Pending Deposit / Withdrawal Requests ({pendingActionCount})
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
          Transaction Monitoring Ledger
        </button>
      </div>

      {/* TAB 1: PENDING DEPOSIT / WITHDRAWAL REQUESTS */}
      {activeTab === "requests" && (
        <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
              Customer Deposit &amp; Withdrawal Requests
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter requests by type"
                value={reqTypeFilter}
                onChange={(e) =>
                  setReqTypeFilter(
                    e.target.value as "all" | "Deposit" | "Withdrawal"
                  )
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Types</option>
                <option value="Deposit">Deposits</option>
                <option value="Withdrawal">Withdrawals</option>
              </select>

              <select
                aria-label="Filter requests by status"
                value={reqStatusFilter}
                onChange={(e) =>
                  setReqStatusFilter(
                    e.target.value as
                      | "all"
                      | "Pending"
                      | "Under Review"
                      | "Approved"
                      | "Rejected"
                  )
                }
                className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Under Review">Under Review (With Admin)</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              <button
                type="button"
                onClick={handleRefreshRequests}
                disabled={isRefreshingRequests}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isRefreshingRequests ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </button>
            </div>
          </div>

          {isLoadingRequests ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
              No deposit or withdrawal requests match the selected filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Request ID</th>
                    <th className="px-5 py-3.5">Customer &amp; Account</th>
                    <th className="px-5 py-3.5">Type &amp; Amount</th>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRequests.map((req) => {
                    const cust = customerMap.get(req.userId);
                    const acc = accountMap.get(req.accountId);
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
                            #{req.accountNumber}{" "}
                            {acc
                              ? `(${acc.status} · ${formatCurrency(
                                  acc.balance
                                )})`
                              : ""}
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
                          {req.description}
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
                          {req.status === "Pending" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRequest(req);
                                setStaffNote(req.staffNote || "");
                              }}
                              className="cursor-pointer rounded-full bg-[#88D8BE] px-3.5 py-1.5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0]"
                            >
                              Review
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {req.status === "Under Review"
                                ? "With Admin"
                                : req.status}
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

      {/* TAB 2: LEDGER MONITORING */}
      {activeTab === "ledger" && (
        <>
          <div className="space-y-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search by transaction ID or account number"
                  value={search}
                  onChange={(e) => {
                    setPage(1);
                    setSearch(e.target.value);
                  }}
                  placeholder="Search Transaction ID, account number, or description..."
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
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                value={status}
                onChange={(e) => {
                  setPage(1);
                  setStatus(e.target.value);
                }}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />

                <label className="ml-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1B2330] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={suspiciousOnly}
                    onChange={(e) => {
                      setPage(1);
                      setSuspiciousOnly(e.target.checked);
                    }}
                    className="accent-[#3C9E82]"
                  />
                  Flagged / Suspicious Only
                </label>
              </div>

              <button
                type="button"
                onClick={() => refetchTransactions()}
                disabled={isFetchingTransactions}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isFetchingTransactions ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
            {isLoadingTransactions ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                No transactions match these filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">Transaction ID</th>
                      <th className="px-5 py-3.5">Type &amp; Accounts</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Risk Flag</th>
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
                              ? `From: ${tx.senderAccountNumber} `
                              : ""}
                            {tx.receiverAccountNumber
                              ? `To: ${tx.receiverAccountNumber}`
                              : ""}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-extrabold text-[#1B2330] dark:text-slate-100">
                          {formatCurrency(tx.amount)}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-full bg-[#EFF6F3] px-2.5 py-1 text-xs font-bold text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300">
                            {tx.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {tx.isSuspicious ? (
                            <span
                              title={tx.suspiciousReason}
                              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Suspicious
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#5EBFA2]" />
                              Normal
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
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
                              onClick={() => setDetailTarget(tx)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#3C9E82]" />
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenFlagModal(tx)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                tx.isSuspicious
                                  ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                                  : "border border-slate-200 text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                              }`}
                            >
                              <Flag className="h-3.5 w-3.5" />
                              {tx.isSuspicious ? "Review Flag" : "Flag"}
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
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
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

      {/* Staff Request Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Review {selectedRequest.type} Request
              </h2>
              <button
                type="button"
                aria-label="Close request modal"
                onClick={() => setSelectedRequest(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="space-y-1 rounded-2xl bg-[#EFF6F3]/70 p-4 dark:bg-slate-800/70">
                <p className="font-mono font-bold text-[#3C9E82] dark:text-emerald-400">
                  {selectedRequest.requestCode || selectedRequest._id}
                </p>
                <p className="text-xl font-black text-[#1B2330] dark:text-slate-100">
                  {formatCurrency(selectedRequest.amount)}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Customer:{" "}
                  {customerMap.get(selectedRequest.userId)?.name || "Customer"}{" "}
                  · Account #{selectedRequest.accountNumber}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Account Status:{" "}
                  <strong className="text-[#1B2330] dark:text-slate-100">
                    {accountMap.get(selectedRequest.accountId)?.status ||
                      "Active"}
                  </strong>{" "}
                  · Current Balance:{" "}
                  <strong className="text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(
                      accountMap.get(selectedRequest.accountId)?.balance || 0
                    )}
                  </strong>
                </p>
                <p className="pt-1 text-slate-700 dark:text-slate-300">
                  Description: {selectedRequest.description}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Staff Verification Note
                </label>
                <textarea
                  rows={3}
                  aria-label="Staff verification note"
                  value={staffNote}
                  onChange={(e) => setStaffNote(e.target.value)}
                  placeholder="Enter verification note for Admin approval (or reason if rejecting)..."
                  className="w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 p-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isProcessingReq}
                  onClick={() => setPendingRequestAction("reject")}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={isProcessingReq}
                  onClick={() => setPendingRequestAction("forward")}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Forward to Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Transaction Details
              </h2>
              <button
                type="button"
                aria-label="Close transaction details modal"
                onClick={() => setDetailTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="space-y-1 rounded-2xl bg-[#EFF6F3]/70 p-4 dark:bg-slate-800/70">
                <p className="font-mono font-bold text-[#3C9E82] dark:text-emerald-400">
                  {detailTarget.transactionId}
                </p>
                <p className="text-2xl font-black text-[#1B2330] dark:text-slate-100">
                  {formatCurrency(detailTarget.amount)}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  {detailTarget.type} · {detailTarget.status} ·{" "}
                  {new Date(detailTarget.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="text-slate-400">Sender Account</p>
                  <p className="mt-1 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                    {detailTarget.senderAccountNumber || "Bank / External"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="text-slate-400">Receiver Account</p>
                  <p className="mt-1 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                    {detailTarget.receiverAccountNumber || "Bank / External"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="text-slate-400">Transfer Fee</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(detailTarget.fee || 0)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                  <p className="text-slate-400">Risk Flag</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {detailTarget.isSuspicious ? "Suspicious" : "Normal"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                <p className="text-slate-400">Description</p>
                <p className="mt-1 font-medium text-[#1B2330] dark:text-slate-100">
                  {detailTarget.description || "—"}
                </p>
              </div>

              {detailTarget.isSuspicious && detailTarget.suspiciousReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  <p className="font-bold">Flagged Reason</p>
                  <p className="mt-0.5">{detailTarget.suspiciousReason}</p>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(detailTarget)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-bold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileDown className="h-3.5 w-3.5 text-[#3C9E82]" />
                  Receipt PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailTarget;
                    setDetailTarget(null);
                    handleOpenFlagModal(target);
                  }}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#1B2330] px-4 text-xs font-bold text-white hover:bg-[#2B374B] dark:bg-[#88D8BE] dark:text-[#1B2330] dark:hover:bg-[#73CCB0]"
                >
                  <Flag className="h-3.5 w-3.5 text-[#88D8BE] dark:text-[#1B2330]" />
                  {detailTarget.isSuspicious
                    ? "Manage Suspicious Flag"
                    : "Flag for Admin Review"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Flag / Clear Suspicious Modal */}
      {flagTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Suspicious Activity Review
              </h2>
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setFlagTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="rounded-xl bg-[#EFF6F3]/60 p-3.5 text-xs dark:bg-slate-800/70">
                <p className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                  {flagTarget.transactionId}
                </p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  {flagTarget.type} ·{" "}
                  <span className="font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(flagTarget.amount)}
                  </span>
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Audit Note / Reason
                </label>
                <textarea
                  rows={3}
                  aria-label="Suspicious activity audit note"
                  value={flagReason}
                  onChange={(e) => setFlagReason(e.target.value)}
                  placeholder="Describe unusual pattern or verification note for Admin review..."
                  className="w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 p-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {flagTarget.isSuspicious && (
                  <button
                    type="button"
                    disabled={isFlagging}
                    onClick={() => setPendingFlagAction(false)}
                    className="h-10 cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-bold text-[#3C9E82] hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                  >
                    Clear Flag
                  </button>
                )}
                <button
                  type="button"
                  disabled={isFlagging}
                  onClick={() => setPendingFlagAction(true)}
                  className="h-10 cursor-pointer rounded-full bg-rose-600 px-5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  Flag for Admin Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Request Forward / Reject */}
      <ConfirmDialog
        open={Boolean(selectedRequest && pendingRequestAction)}
        title={
          pendingRequestAction === "forward"
            ? "Forward Request to Admin"
            : `Reject ${selectedRequest?.type || ""} Request`
        }
        description={
          pendingRequestAction === "forward"
            ? `Forward ${selectedRequest?.type.toLowerCase()} request of ${formatCurrency(
                selectedRequest?.amount || 0
              )} for account #${
                selectedRequest?.accountNumber
              } to Admin for final approval?`
            : `Reject this ${selectedRequest?.type.toLowerCase()} request of ${formatCurrency(
                selectedRequest?.amount || 0
              )} for account #${selectedRequest?.accountNumber}?`
        }
        confirmLabel={
          pendingRequestAction === "forward"
            ? "Forward to Admin"
            : "Reject Request"
        }
        tone={pendingRequestAction === "reject" ? "danger" : "primary"}
        loading={isProcessingReq}
        onConfirm={handleConfirmRequestAction}
        onCancel={() => setPendingRequestAction(null)}
      />

      {/* Confirm Suspicious Flag / Clear */}
      <ConfirmDialog
        open={Boolean(flagTarget && pendingFlagAction !== null)}
        title={
          pendingFlagAction
            ? "Flag Transaction as Suspicious"
            : "Clear Suspicious Flag"
        }
        description={
          pendingFlagAction
            ? `Flag transaction ${flagTarget?.transactionId} (${formatCurrency(
                flagTarget?.amount || 0
              )}) as suspicious and escalate it for Administrator security review?`
            : `Clear the suspicious activity flag on transaction ${flagTarget?.transactionId}?`
        }
        confirmLabel={
          pendingFlagAction ? "Flag for Admin Review" : "Clear Flag"
        }
        tone={pendingFlagAction ? "danger" : "primary"}
        loading={isFlagging}
        onConfirm={handleConfirmSubmitFlag}
        onCancel={() => setPendingFlagAction(null)}
      />
    </div>
  );
}