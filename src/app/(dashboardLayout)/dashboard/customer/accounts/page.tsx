"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Download,
  FileText,
  ShieldCheck,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  BankAccount,
  TransactionRecord,
  useGetAccountRequestsQuery,
  useGetAccountsQuery,
  useGetUserProfileQuery,
  useLazyGetTransactionsQuery,
  useSubmitAccountRequestMutation,
} from "@/store/api/finovaApi";
import { downloadAccountStatementPdf } from "@/lib/pdfExport";

export default function CustomerAccountsPage() {
  const { data: accountsRes, isLoading: loadingAccounts } = useGetAccountsQuery();
  const { data: requestsRes, isLoading: loadingRequests } =
    useGetAccountRequestsQuery();
  const { data: profileRes, isLoading: loadingProfile } =
    useGetUserProfileQuery();

  const [submitAccountRequest, { isLoading: isSubmittingApp }] =
    useSubmitAccountRequestMutation();
  const [fetchAccountTxs, { isFetching: loadingTxs }] =
    useLazyGetTransactionsQuery();

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [accountType, setAccountType] = useState<
    "Savings" | "Current" | "Business"
  >("Savings");
  const [purpose, setPurpose] = useState("");

  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(
    null
  );
  const [accountTxs, setAccountTxs] = useState<TransactionRecord[]>([]);

  const accounts = accountsRes?.data || [];
  const applications = requestsRes?.data || [];
  const isKycVerified = Boolean(profileRes?.user?.kycVerified);
  const verificationStatus =
    profileRes?.user?.verificationStatus || "incomplete";
  const loading = loadingAccounts || loadingRequests || loadingProfile;

  const handleApplyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitAccountRequest({
        accountType,
        purpose: purpose.trim() || `${accountType} banking account`,
      }).unwrap();

      toast.success("Account application submitted for Staff review!");
      setShowApplyModal(false);
      setPurpose("");
    } catch (err) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to submit account application.";
      toast.error(message);
    }
  };

  const handleInspectAccount = async (acc: BankAccount) => {
    setSelectedAccount(acc);
    try {
      const res = await fetchAccountTxs({
        accountId: acc._id,
        limit: 10,
      }).unwrap();
      setAccountTxs(res.data || []);
    } catch {
      toast.error("Failed to load account transactions.");
    }
  };

  const handleDownloadStatement = async (
    acc: BankAccount,
    format: "pdf" | "csv" = "pdf"
  ) => {
    setDownloadingId(`${acc._id}-${format}`);
    try {
      const res = await fetchAccountTxs({
        accountId: acc._id,
        limit: 100,
      }).unwrap();
      const rows = res.data || [];

      if (format === "pdf") {
        downloadAccountStatementPdf(acc, rows, profileRes?.user?.name);
        toast.success("PDF account statement downloaded.");
        return;
      }

      const header = "Transaction ID,Type,Amount,Fee,Status,Description,Date\n";
      const csvBody = rows
        .map((r) =>
          [
            r.transactionId,
            r.type,
            r.amount,
            r.fee,
            r.status,
            `"${(r.description || "").replace(/"/g, '""')}"`,
            new Date(r.createdAt).toISOString(),
          ].join(",")
        )
        .join("\n");

      const blob = new Blob([header + csvBody], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finova-statement-${acc.accountNumber}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV account statement exported.");
    } catch {
      toast.error("Failed to download statement.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            My Bank Accounts
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Apply for Savings, Current, or Business accounts, inspect balances,
            and download PDF or CSV statements.
          </p>
        </div>

        {isKycVerified && (
          <button
            type="button"
            onClick={() => setShowApplyModal(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition hover:bg-[#73CCB0] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Apply for Bank Account
          </button>
        )}
      </div>

      {!loading && !isKycVerified && (
        <div className="rounded-2xl border border-[#F2BE42]/50 bg-[#FFFDF5] dark:bg-amber-950/30 p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#D49B1A] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                {verificationStatus === "pending"
                  ? "KYC Verification Pending"
                  : "KYC Verification Required Before Opening an Account"}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {verificationStatus === "pending"
                  ? "Your KYC profile is under Staff review. You can apply for a bank account once verified."
                  : "Complete your personal profile and submit your National ID for Staff verification first."}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/customer/profile"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#88D8BE] px-4 py-2 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] shrink-0"
          >
            Go to Profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading your bank accounts...
        </div>
      ) : accounts.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No bank accounts opened yet.{" "}
          {isKycVerified
            ? "Click 'Apply for Bank Account' above to request your first account."
            : "Complete KYC verification to apply for your first account."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {accounts.map((acc) => (
            <div
              key={acc._id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6F3] dark:bg-slate-800 text-[#3C9E82]">
                      <Wallet className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                        {acc.accountType} Account
                      </p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        #{acc.accountNumber}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                      acc.status === "Active"
                        ? "bg-[#EFF6F3] dark:bg-emerald-950/60 text-[#3C9E82]"
                        : acc.status === "Frozen"
                        ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                        : "bg-red-50 dark:bg-rose-950/60 text-red-600 dark:text-rose-400"
                    }`}
                  >
                    {acc.status}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Available Balance</p>
                  <p className="text-3xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums mt-0.5">
                    ${acc.balance.toLocaleString()}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Daily Limit</span>
                    <span className="font-bold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      ${acc.dailyTransferLimit.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Max Single</span>
                    <span className="font-bold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      ${acc.maxSingleTransaction.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Min Balance</span>
                    <span className="font-bold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      ${acc.minBalance.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#3C9E82]" />
                  Opened {new Date(acc.createdAt).toLocaleDateString()}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleInspectAccount(acc)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-[#1B2330] dark:text-slate-100 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#3C9E82]" />
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadStatement(acc, "pdf")}
                    disabled={downloadingId === `${acc._id}-pdf`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#88D8BE] hover:bg-[#73CCB0] text-xs font-bold text-[#1B2330] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {downloadingId === `${acc._id}-pdf` ? "PDF..." : "Statement PDF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadStatement(acc, "csv")}
                    disabled={downloadingId === `${acc._id}-csv`}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#EFF6F3] dark:bg-slate-800 hover:bg-[#88D8BE] text-xs font-bold text-[#1B2330] dark:text-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {downloadingId === `${acc._id}-csv` ? "CSV..." : "CSV"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {applications.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
            My Bank Account Applications
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {applications.map((app) => (
              <div
                key={app._id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-[#1B2330] dark:text-slate-100">
                    <span className="font-mono text-[#3C9E82] mr-2">
                      {app.requestCode}
                    </span>
                    {app.accountType} Account
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {app.purpose} · Applied{" "}
                    {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                  {app.createdAccountNumber && (
                    <p className="font-mono text-[#3C9E82] font-semibold mt-0.5">
                      Opened Account: #{app.createdAccountNumber}
                    </p>
                  )}
                  {app.reviewNote && (
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      Note: {app.reviewNote}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 font-bold ${
                    app.status === "Approved"
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#3C9E82]"
                      : app.status === "Rejected"
                      ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400"
                      : "bg-amber-50 dark:bg-amber-950/60 text-[#D49B1A]"
                  }`}
                >
                  {app.status === "Approved" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : app.status === "Rejected" ? (
                    <XCircle className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5" />
                  )}
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Apply for a Bank Account
              </h2>
              <button
                type="button"
                aria-label="Close application modal"
                onClick={() => setShowApplyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplyAccount} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Account Type *
                </label>
                <select
                  aria-label="Account type"
                  value={accountType}
                  onChange={(e) =>
                    setAccountType(
                      e.target.value as "Savings" | "Current" | "Business"
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                >
                  <option value="Savings">Savings Account</option>
                  <option value="Current">Current Account</option>
                  <option value="Business">Business Account</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Purpose / Usage Note
                </label>
                <textarea
                  rows={3}
                  aria-label="Account purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Personal savings, monthly salary, or business operations..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 p-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900 resize-none"
                />
              </div>

              <p className="rounded-xl bg-[#EFF6F3] dark:bg-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300">
                Staff will review your application and generate your unique
                12-digit account number with an initial balance of{" "}
                <strong>$0.00</strong>.
              </p>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingApp}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingApp ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  {selectedAccount.accountType} Account Details
                </h2>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  #{selectedAccount.accountNumber}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close account detail modal"
                onClick={() => setSelectedAccount(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="rounded-2xl bg-[#EFF6F3]/70 dark:bg-slate-800/80 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Available Balance</p>
                  <p className="text-2xl font-black text-[#3C9E82]">
                    ${selectedAccount.balance.toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadStatement(selectedAccount, "pdf")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#88D8BE] px-3.5 py-2 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Statement PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadStatement(selectedAccount, "csv")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#3C9E82]" />
                    CSV
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Recent Account Transactions
                </h3>
                {loadingTxs ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                    Loading transactions...
                  </p>
                ) : accountTxs.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                    No transactions on this account yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    {accountTxs.map((tx) => (
                      <div
                        key={tx._id}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#1B2330] dark:text-slate-100">{tx.type}</p>
                          <p className="text-[11px] text-slate-400">
                            {tx.transactionId} ·{" "}
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-[#1B2330] dark:text-slate-100">
                            ${tx.amount.toLocaleString()}
                          </p>
                          <p className="text-[11px] text-[#3C9E82] font-semibold">
                            {tx.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}