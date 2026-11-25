"use client";

import React, { useMemo, useState } from "react";
import {
  Landmark,
  Check,
  X,
  RefreshCw,
  Eye,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminLoansQuery,
  useGetAdminUsersQuery,
  useGetAdminAccountsQuery,
  useGetAdminTransactionsQuery,
  useDecideLoanMutation,
  type AdminLoanRecord,
  type AdminUserRecord,
  type BankAccountRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function AdminLoansPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedLoan, setSelectedLoan] = useState<AdminLoanRecord | null>(null);
  const [approvedAmountInput, setApprovedAmountInput] = useState("");

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
    action: () => Promise<void>;
  } | null>(null);

  const {
    data: loans = [],
    isLoading: loading,
    isFetching,
    refetch,
  } = useGetAdminLoansQuery({ status: statusFilter });

  const { data: customers = [] } = useGetAdminUsersQuery();
  const { data: accounts = [] } = useGetAdminAccountsQuery();
  const { data: repaymentData } = useGetAdminTransactionsQuery({
    type: "Loan Repayment",
    limit: 100,
  });

  const [decideLoan, { isLoading: isDeciding }] = useDecideLoanMutation();

  const repaymentTxs = repaymentData?.data || [];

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

  const openModal = (loan: AdminLoanRecord) => {
    setSelectedLoan(loan);
    setApprovedAmountInput(String(loan.approvedAmount || loan.requestedAmount));
  };

  const requestDecision = (
    loan: AdminLoanRecord,
    decision: "Approved" | "Rejected",
    customApprovedAmount?: number
  ) => {
    const applicant = customerMap.get(loan.userId);
    const account = accountMap.get(loan.accountId);
    const finalAmount =
      customApprovedAmount && customApprovedAmount > 0
        ? customApprovedAmount
        : loan.requestedAmount;

    if (decision === "Approved" && (!Number.isFinite(finalAmount) || finalAmount <= 0)) {
      toast.error("Approved disbursement amount must be greater than 0.");
      return;
    }

    setConfirmState({
      title:
        decision === "Approved"
          ? "Approve & Disburse Loan?"
          : "Reject Loan Application?",
      description:
        decision === "Approved"
          ? `Approve ${loan.loanType} loan for ${
              applicant?.name || "Customer"
            } and atomically disburse ${formatCurrency(finalAmount)} to account #${
              account?.accountNumber || "linked account"
            }?`
          : `Reject ${loan.loanType} loan application of ${formatCurrency(
              loan.requestedAmount
            )} for ${applicant?.name || "Customer"}? This cannot be undone.`,
      confirmLabel:
        decision === "Approved" ? "Approve & Disburse" : "Reject Application",
      tone: decision === "Approved" ? "primary" : "danger",
      action: async () => {
        try {
          await decideLoan({
            loanId: loan._id,
            decision,
            ...(decision === "Approved" && customApprovedAmount && customApprovedAmount > 0
              ? { approvedAmount: customApprovedAmount }
              : {}),
          }).unwrap();

          toast.success(
            decision === "Approved"
              ? "Loan approved and disbursed to customer account!"
              : "Loan application rejected."
          );
          setSelectedLoan(null);
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Could not process loan decision.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const awaitingCount = loans.filter(
    (l) => l.status === "Pending" || l.status === "Under Review"
  ).length;
  const activePortfolio = loans
    .filter((l) => l.status === "Active")
    .reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1B2330]/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1B2330] sm:text-3xl dark:text-slate-100">
            <Landmark className="h-6 w-6 text-[#3C9E82]" />
            Loan Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Review staff verification notes, approve &amp; disburse loans atomically,
            and inspect repayment history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter loans by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-[#1B2330]/[0.08] bg-white px-3.5 text-xs font-semibold text-[#1B2330] outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review (Forwarded)</option>
            <option value="Active">Active</option>
            <option value="Rejected">Rejected</option>
            <option value="Completed">Completed</option>
          </select>

          <button
            type="button"
            aria-label="Refresh loans"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Loans
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
            {loans.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Awaiting Decision
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A] dark:text-amber-400">
            {awaitingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Remaining Balance
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82] dark:text-emerald-400">
            {formatCurrency(activePortfolio)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading loan applications...
          </p>
        ) : loans.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No loan applications found.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-[#EFF6F3]/40 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <th className="px-5 py-3.5">Applicant &amp; Account</th>
                <th className="px-5 py-3.5">Loan Type &amp; Term</th>
                <th className="px-5 py-3.5">Requested / Income</th>
                <th className="px-5 py-3.5">Staff Notes</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {loans.map((loan) => {
                const applicant = customerMap.get(loan.userId);
                const account = accountMap.get(loan.accountId);
                const canDecide =
                  loan.status === "Pending" || loan.status === "Under Review";
                return (
                  <tr
                    key={loan._id}
                    className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-[#1B2330] dark:text-slate-100">
                        {applicant?.name || "Customer"}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {account
                          ? `#${account.accountNumber} (${account.accountType})`
                          : applicant?.email || loan.userId}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#1B2330] dark:text-slate-100">
                      {loan.loanType}
                      <span className="block text-[11px] font-normal tabular-nums text-slate-400">
                        {loan.durationMonths} mo · {loan.interestRate}% APR
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold tabular-nums text-[#3C9E82] dark:text-emerald-400">
                        {formatCurrency(loan.approvedAmount || loan.requestedAmount)}
                      </p>
                      <p className="text-[11px] tabular-nums text-slate-400">
                        Income: {formatCurrency(loan.monthlyIncome)}/mo (
                        {loan.employmentStatus})
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <FileText className="h-3.5 w-3.5 text-[#3C9E82]" />
                        {loan.staffNotes?.length || 0} note(s)
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          loan.status === "Active" || loan.status === "Completed"
                            ? "bg-emerald-50 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                            : loan.status === "Rejected"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                              : loan.status === "Under Review"
                                ? "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                : "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {loan.status}
                      </span>
                    </td>
                    <td className="space-x-2 whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(loan)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#3C9E82]" />
                        {canDecide ? "Review" : "History"}
                      </button>
                      {canDecide && (
                        <>
                          <button
                            type="button"
                            disabled={isDeciding}
                            onClick={() => requestDecision(loan, "Approved")}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#88D8BE] px-3 py-1.5 font-bold text-[#1B2330] transition hover:bg-[#73CCB0] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={isDeciding}
                            onClick={() => requestDecision(loan, "Rejected")}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Admin Loan Review, Disbursement & Repayment History Modal */}
      {selectedLoan && (() => {
        const cust = customerMap.get(selectedLoan.userId);
        const acc = accountMap.get(selectedLoan.accountId);
        const canDecide =
          selectedLoan.status === "Pending" || selectedLoan.status === "Under Review";
        const customerRepayments = repaymentTxs.filter(
          (tx) => tx.userId === selectedLoan.userId
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  {selectedLoan.loanType} Loan Details &amp; History
                </h2>
                <button
                  type="button"
                  aria-label="Close loan details modal"
                  onClick={() => setSelectedLoan(null)}
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-5 p-6 text-xs">
                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#EFF6F3]/60 p-4 dark:bg-slate-800/70">
                  <div>
                    <p className="text-slate-400">Applicant</p>
                    <p className="mt-0.5 font-bold text-[#1B2330] dark:text-slate-100">
                      {cust?.name || "Customer"}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {cust?.email || ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Disbursement Account</p>
                    <p className="mt-0.5 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                      {acc ? `#${acc.accountNumber}` : "—"}
                    </p>
                    {acc && (
                      <p className="text-slate-500 dark:text-slate-400">
                        {acc.accountType} · {formatCurrency(acc.balance)}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-slate-400">Requested / Term</p>
                    <p className="mt-0.5 font-extrabold text-[#1B2330] dark:text-slate-100">
                      {formatCurrency(selectedLoan.requestedAmount)} ·{" "}
                      {selectedLoan.durationMonths} mos ({selectedLoan.interestRate}%)
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Remaining Balance</p>
                    <p className="mt-0.5 font-extrabold text-[#3C9E82] dark:text-emerald-400">
                      {selectedLoan.remainingBalance !== undefined
                        ? formatCurrency(selectedLoan.remainingBalance)
                        : "—"}
                    </p>
                  </div>
                </div>

                {/* Staff Notes */}
                <div>
                  <p className="mb-2 font-bold text-[#1B2330] dark:text-slate-100">
                    Staff Verification Notes ({selectedLoan.staffNotes?.length || 0})
                  </p>
                  {selectedLoan.staffNotes?.length ? (
                    <div className="space-y-2">
                      {selectedLoan.staffNotes.map((n, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60"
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
                    <p className="text-slate-400">No staff notes attached.</p>
                  )}
                </div>

                {/* Decision Form for Pending / Under Review */}
                {canDecide && (
                  <div className="space-y-3 rounded-2xl border border-[#5EBFA2]/40 bg-[#EFF6F3]/40 p-4 dark:border-emerald-500/30 dark:bg-slate-800/60">
                    <div>
                      <label className="mb-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        Approved Disbursement Amount (USD)
                      </label>
                      <input
                        type="number"
                        aria-label="Approved disbursement amount"
                        min="1"
                        step="1"
                        value={approvedAmountInput}
                        onChange={(e) => setApprovedAmountInput(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={isDeciding}
                        onClick={() => requestDecision(selectedLoan, "Rejected")}
                        className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-4 font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={isDeciding}
                        onClick={() =>
                          requestDecision(
                            selectedLoan,
                            "Approved",
                            Number(approvedAmountInput)
                          )
                        }
                        className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#88D8BE] px-5 font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve &amp; Disburse
                      </button>
                    </div>
                  </div>
                )}

                {/* Repayment Schedule */}
                {selectedLoan.repaymentSchedule &&
                  selectedLoan.repaymentSchedule.length > 0 && (
                    <div>
                      <p className="mb-2 font-bold text-[#1B2330] dark:text-slate-100">
                        Repayment Schedule
                      </p>
                      <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                        {selectedLoan.repaymentSchedule.map((item) => (
                          <div
                            key={item.installmentNumber}
                            className="flex items-center justify-between px-3.5 py-2 text-[#1B2330] dark:text-slate-200"
                          >
                            <span>
                              Month {item.installmentNumber} · Due{" "}
                              {new Date(item.dueDate).toLocaleDateString()}
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="font-bold tabular-nums">
                                {formatCurrency(item.amount)}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${
                                  item.status === "Paid"
                                    ? "text-[#3C9E82] dark:text-emerald-400"
                                    : "text-[#D49B1A] dark:text-amber-400"
                                }`}
                              >
                                {item.status === "Paid" ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <Clock className="h-3 w-3" />
                                )}
                                {item.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Loan Repayment Transaction History */}
                <div>
                  <p className="mb-2 font-bold text-[#1B2330] dark:text-slate-100">
                    Customer Loan Repayment History ({customerRepayments.length})
                  </p>
                  {customerRepayments.length === 0 ? (
                    <p className="text-slate-400">
                      No loan repayment transactions recorded yet.
                    </p>
                  ) : (
                    <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                      {customerRepayments.map((tx) => (
                        <div
                          key={tx._id}
                          className="flex items-center justify-between gap-2 px-3.5 py-2"
                        >
                          <div>
                            <p className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                              {tx.transactionId}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {tx.description || "Loan Repayment"} ·{" "}
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="font-bold tabular-nums text-[#3C9E82] dark:text-emerald-400">
                            {formatCurrency(tx.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        tone={confirmState?.tone || "primary"}
        loading={isDeciding}
        onConfirm={() => {
          confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}