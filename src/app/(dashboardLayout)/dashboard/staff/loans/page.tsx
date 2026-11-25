"use client";

import React, { useMemo, useState } from "react";
import {
  FileText,
  Send,
  MessageSquarePlus,
  X,
  RefreshCw,
  Clock,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminLoansQuery,
  useGetAdminUsersQuery,
  useGetAdminAccountsQuery,
  useStaffReviewLoanMutation,
  type AdminLoanRecord,
  type AdminUserRecord,
  type BankAccountRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function StaffLoansPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedLoan, setSelectedLoan] = useState<AdminLoanRecord | null>(
    null
  );
  const [noteInput, setNoteInput] = useState("");
  const [confirmForwardOpen, setConfirmForwardOpen] = useState(false);

  const {
    data: loans = [],
    isLoading: isLoadingLoans,
    isFetching: isFetchingLoans,
    refetch: refetchLoans,
  } = useGetAdminLoansQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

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

  const [staffReviewLoan, { isLoading: isSubmitting }] =
    useStaffReviewLoanMutation();

  const isRefreshing =
    isFetchingLoans || isFetchingUsers || isFetchingAccounts;

  const handleRefreshAll = () => {
    refetchLoans();
    refetchUsers();
    refetchAccounts();
  };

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

  const handleStaffReview = async (forwardToAdmin: boolean) => {
    if (!selectedLoan) return;
    if (!noteInput.trim() && !forwardToAdmin) {
      toast.error("Please enter an internal verification note.");
      return;
    }

    try {
      const res = await staffReviewLoan({
        loanId: selectedLoan._id,
        note: noteInput.trim(),
        forwardToAdmin,
      }).unwrap();

      toast.success(res.message || "Loan review saved.");
      setConfirmForwardOpen(false);
      setNoteInput("");
      setSelectedLoan(null);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Could not submit review."
      );
    }
  };

  const pendingCount = loans.filter((l) => l.status === "Pending").length;
  const underReviewCount = loans.filter(
    (l) => l.status === "Under Review"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Loan Application Review
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review customer &amp; bank account details, add internal notes, and
            forward qualified loans to Admin for final decision.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter loan applications by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Applications</option>
            <option value="Pending">Pending Staff Review</option>
            <option value="Under Review">Forwarded (Under Review)</option>
            <option value="Active">Active / Disbursed</option>
            <option value="Rejected">Rejected</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            aria-label="Refresh loan applications"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Applications
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
            {loans.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Awaiting Staff Review
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A] dark:text-amber-400">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Forwarded to Admin
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82] dark:text-emerald-400">
            {underReviewCount}
          </p>
        </div>
      </div>

      {/* Loans Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {isLoadingLoans ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
          </div>
        ) : loans.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No loan applications found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Applicant</th>
                  <th className="px-5 py-3.5">Bank Account</th>
                  <th className="px-5 py-3.5">Loan Type &amp; Term</th>
                  <th className="px-5 py-3.5">Requested</th>
                  <th className="px-5 py-3.5">Income / Employment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loans.map((loan) => {
                  const applicant = customerMap.get(loan.userId);
                  const account = accountMap.get(loan.accountId);
                  return (
                    <tr
                      key={loan._id}
                      className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#1B2330] dark:text-slate-100">
                          {applicant?.name || "Customer"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {applicant?.email || loan.userId}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {account ? (
                          <>
                            <p className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                              #{account.accountNumber}
                            </p>
                            <p className="text-slate-400">
                              {account.accountType} ·{" "}
                              {formatCurrency(account.balance)}
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                          {loan.loanType} Loan
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {loan.durationMonths} mos · {loan.interestRate}% APR
                        </p>
                      </td>
                      <td className="px-5 py-4 font-extrabold text-[#1B2330] dark:text-slate-100">
                        {formatCurrency(loan.requestedAmount)}
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                          {formatCurrency(loan.monthlyIncome)}/mo
                        </p>
                        <p className="text-slate-400">
                          {loan.employmentStatus}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                            loan.status === "Pending"
                              ? "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                              : loan.status === "Under Review"
                              ? "bg-[#EFF6F3] text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                              : loan.status === "Rejected"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                          }`}
                        >
                          {loan.status === "Pending" && (
                            <Clock className="h-3 w-3" />
                          )}
                          {loan.status === "Under Review" && (
                            <Send className="h-3 w-3" />
                          )}
                          {(loan.status === "Active" ||
                            loan.status === "Completed") && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLoan(loan);
                            setNoteInput("");
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#3C9E82]" />
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Loan Staff Review Modal */}
      {selectedLoan &&
        (() => {
          const cust = customerMap.get(selectedLoan.userId);
          const acc = accountMap.get(selectedLoan.accountId);
          const isKycOk = Boolean(
            cust?.kycVerified || cust?.verificationStatus === "verified"
          );
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
              <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                    Staff Loan Verification
                  </h2>
                  <button
                    type="button"
                    aria-label="Close loan review modal"
                    onClick={() => setSelectedLoan(null)}
                    className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#1B2330] dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-5 p-6">
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#EFF6F3]/60 p-4 text-xs dark:bg-slate-800/70">
                    <div>
                      <p className="text-slate-400">Applicant</p>
                      <p className="mt-0.5 font-bold text-[#1B2330] dark:text-slate-100">
                        {cust?.name || "Customer"}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {cust?.phone || cust?.email || ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">KYC Status</p>
                      <p
                        className={`mt-0.5 font-bold ${
                          isKycOk
                            ? "text-[#3C9E82] dark:text-emerald-400"
                            : "text-[#D49B1A] dark:text-amber-400"
                        }`}
                      >
                        {isKycOk ? "Verified" : "Pending KYC"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Bank Account</p>
                      <p className="mt-0.5 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                        {acc ? `#${acc.accountNumber}` : "—"}
                      </p>
                      {acc && (
                        <p className="text-slate-500 dark:text-slate-400">
                          {acc.accountType} ({acc.status}) · Bal:{" "}
                          {formatCurrency(acc.balance)}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-slate-400">Requested / Income</p>
                      <p className="mt-0.5 font-extrabold text-[#1B2330] dark:text-slate-100">
                        {formatCurrency(selectedLoan.requestedAmount)}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {formatCurrency(selectedLoan.monthlyIncome)}/mo ·{" "}
                        {selectedLoan.employmentStatus}
                      </p>
                    </div>
                  </div>

                  {selectedLoan.description && (
                    <div>
                      <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Applicant Purpose
                      </p>
                      <p className="rounded-xl border border-slate-200 p-3 text-xs text-[#1B2330] dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200">
                        {selectedLoan.description}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Internal Verification Notes (
                      {selectedLoan.staffNotes?.length || 0})
                    </p>
                    {selectedLoan.staffNotes?.length ? (
                      <div className="space-y-2">
                        {selectedLoan.staffNotes.map((n, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/60"
                          >
                            <p className="text-[#1B2330] dark:text-slate-100">
                              {n.note}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        No internal notes recorded yet.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                      Add Staff Verification Note
                    </label>
                    <textarea
                      rows={3}
                      aria-label="Internal staff verification note"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="e.g. Employment & monthly income verified; eligible for Admin approval."
                      className="w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 p-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                    />
                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Staff cannot approve loans or alter bank-wide financial
                      settings. Forward verified applications to Admin for final
                      disbursement.
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleStaffReview(false)}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-bold text-[#1B2330] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Save Note Only
                    </button>

                    {selectedLoan.status === "Pending" && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setConfirmForwardOpen(true)}
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Forward to Admin
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      <ConfirmDialog
        open={confirmForwardOpen && Boolean(selectedLoan)}
        title="Forward Loan Application to Admin"
        description={
          selectedLoan
            ? `Forward this ${selectedLoan.loanType} loan request for ${formatCurrency(
                selectedLoan.requestedAmount
              )} to an Administrator for final approval and disbursement?`
            : ""
        }
        confirmLabel="Forward to Admin"
        tone="primary"
        loading={isSubmitting}
        onConfirm={() => handleStaffReview(true)}
        onCancel={() => setConfirmForwardOpen(false)}
      />
    </div>
  );
}