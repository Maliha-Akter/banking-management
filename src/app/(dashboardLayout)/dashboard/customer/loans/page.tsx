"use client";

import React, { useMemo, useState } from "react";
import {
  Landmark,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Plus,
  X,
  Wallet,
  CreditCard,
  History,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-toastify";
import TwoFactorOtpBox from "@/components/TwoFactorOtpBox";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  BankAccount,
  LoanRecord,
  useApplyLoanMutation,
  useGetAccountsQuery,
  useGetLoansQuery,
  useGetTransactionsQuery,
  useGetUserProfileQuery,
  useRepayLoanMutation,
} from "@/store/api/finovaApi";
import { setSelectedLoanId } from "@/store/features/loans/loansSlice";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

const LOAN_RATES: Record<LoanRecord["loanType"], number> = {
  Personal: 10.5,
  Home: 7.2,
  Auto: 8.5,
  Business: 11.0,
  Education: 6.5,
};

export default function CustomerLoansPage() {
  const dispatch = useAppDispatch();
  const repayLoanId = useAppSelector((state) => state.loans.selectedLoanId);

  const { data: loansRes, isLoading: loadingLoans } = useGetLoansQuery();
  const { data: accountsRes } = useGetAccountsQuery();
  const { data: txRes } = useGetTransactionsQuery({
    type: "Loan Repayment",
    limit: 100,
  });
  const { data: profileRes } = useGetUserProfileQuery();

  const [applyLoan, { isLoading: isApplying }] = useApplyLoanMutation();
  const [repayLoan, { isLoading: isRepaying }] = useRepayLoanMutation();

  const loans = useMemo(() => loansRes?.data || [], [loansRes?.data]);
  const accounts = useMemo(() => accountsRes?.data || [], [accountsRes?.data]);
  const repaymentHistory = useMemo(() => txRes?.data || [], [txRes?.data]);
  const hasTransactionPin = Boolean(profileRes?.user?.hasTransactionPin);
  const twoFactorEnabled = Boolean(profileRes?.user?.twoFactorEnabled);

  const [expandedLoanId, setExpandedLoanId] = useState<string | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    accountId: "",
    loanType: "Personal" as LoanRecord["loanType"],
    requestedAmount: "",
    durationMonths: "12",
    monthlyIncome: "",
    employmentStatus: "Salaried",
    description: "",
  });

  const [repayAmount, setRepayAmount] = useState("");
  const [repayPin, setRepayPin] = useState("");
  const [repayTwoFactorCode, setRepayTwoFactorCode] = useState("");

  const accountMap = useMemo(() => {
    const map = new Map<string, BankAccount>();
    accounts.forEach((a) => map.set(a._id, a));
    return map;
  }, [accounts]);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.status === "Active"),
    [accounts]
  );

  const effectiveApplyAccountId =
    applyForm.accountId || activeAccounts[0]?._id || "";

  const activeLoans = useMemo(
    () => loans.filter((l) => l.status === "Active" && l.remainingBalance > 0),
    [loans]
  );

  const selectedRepayLoan = useMemo(
    () => activeLoans.find((l) => l._id === repayLoanId) || null,
    [activeLoans, repayLoanId]
  );

  const nextInstallmentForSelected = useMemo(() => {
    if (!selectedRepayLoan) return null;
    return (
      selectedRepayLoan.repaymentSchedule.find(
        (item) => item.status === "Pending"
      ) || null
    );
  }, [selectedRepayLoan]);

  const nextDueAmount = useMemo(() => {
    if (!nextInstallmentForSelected) return 0;
    return Math.max(
      0,
      Number(
        (
          nextInstallmentForSelected.amount -
          (nextInstallmentForSelected.paidAmount || 0)
        ).toFixed(2)
      )
    );
  }, [nextInstallmentForSelected]);

  const linkedRepayAccount = useMemo(
    () =>
      selectedRepayLoan ? accountMap.get(selectedRepayLoan.accountId) : undefined,
    [selectedRepayLoan, accountMap]
  );

  const openRepayModal = (loan: LoanRecord) => {
    const nextInst = loan.repaymentSchedule.find((i) => i.status === "Pending");
    const defaultAmt = nextInst
      ? Math.min(
          loan.remainingBalance,
          Number((nextInst.amount - (nextInst.paidAmount || 0)).toFixed(2))
        )
      : loan.remainingBalance;
    dispatch(setSelectedLoanId(loan._id));
    setRepayAmount(defaultAmt > 0 ? String(defaultAmt) : "");
    setRepayPin("");
    setRepayTwoFactorCode("");
  };

  const handleSelectLoanInModal = (nextLoanId: string) => {
    const target = activeLoans.find((l) => l._id === nextLoanId);
    dispatch(setSelectedLoanId(nextLoanId));
    setRepayTwoFactorCode("");
    if (target) {
      const nextInst = target.repaymentSchedule.find(
        (i) => i.status === "Pending"
      );
      const defaultAmt = nextInst
        ? Math.min(
            target.remainingBalance,
            Number((nextInst.amount - (nextInst.paidAmount || 0)).toFixed(2))
          )
        : target.remainingBalance;
      setRepayAmount(defaultAmt > 0 ? String(defaultAmt) : "");
    }
  };

  const handleApplyLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(applyForm.requestedAmount);
    const monthsNum = Number(applyForm.durationMonths);
    const incomeNum = Number(applyForm.monthlyIncome);

    if (!effectiveApplyAccountId) {
      toast.error("Please select an active disbursement account.");
      return;
    }
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast.error("Enter a valid loan amount.");
      return;
    }

    try {
      const res = await applyLoan({
        accountId: effectiveApplyAccountId,
        loanType: applyForm.loanType,
        requestedAmount: amountNum,
        durationMonths: monthsNum,
        monthlyIncome: incomeNum,
        employmentStatus: applyForm.employmentStatus,
        description: applyForm.description.trim(),
      }).unwrap();

      toast.success(res.message || "Loan application submitted.");
      setShowApplyModal(false);
      setApplyForm((prev) => ({
        ...prev,
        requestedAmount: "",
        monthlyIncome: "",
        description: "",
      }));
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not submit loan application.";
      toast.error(msg);
    }
  };

  const handleSubmitRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepayLoan) return;

    const parsedAmount = Number(repayAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid positive repayment amount.");
      return;
    }
    if (linkedRepayAccount && parsedAmount > linkedRepayAccount.balance) {
      toast.error("Insufficient balance in your linked repayment account.");
      return;
    }
    if (hasTransactionPin && !repayPin.trim()) {
      toast.error("Enter your Transaction PIN to authorize repayment.");
      return;
    }
    if (twoFactorEnabled && !/^\d{6}$/.test(repayTwoFactorCode.trim())) {
      toast.error("Enter your 6-digit 2FA verification code.");
      return;
    }

    try {
      const res = await repayLoan({
        loanId: selectedRepayLoan._id,
        amount: parsedAmount,
        ...(repayPin.trim() ? { transactionPin: repayPin.trim() } : {}),
        ...(twoFactorEnabled
          ? { twoFactorCode: repayTwoFactorCode.trim() }
          : {}),
        idempotencyKey: crypto.randomUUID(),
      }).unwrap();

      toast.success(res.message || "Loan repayment processed successfully.");
      dispatch(setSelectedLoanId(null));
      setRepayAmount("");
      setRepayPin("");
      setRepayTwoFactorCode("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Repayment failed.";
      toast.error(msg);
    }
  };

  const estimatedEmi = useMemo(() => {
    const p = Number(applyForm.requestedAmount) || 0;
    const n = Number(applyForm.durationMonths) || 12;
    const annualRate = LOAN_RATES[applyForm.loanType] || 10;
    const r = annualRate / 12 / 100;
    if (p <= 0 || n <= 0) return 0;
    if (r === 0) return p / n;
    return (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }, [applyForm.requestedAmount, applyForm.durationMonths, applyForm.loanType]);

  const totalRemainingDebt = useMemo(
    () => activeLoans.reduce((sum, l) => sum + (l.remainingBalance || 0), 0),
    [activeLoans]
  );

  const completedCount = useMemo(
    () => loans.filter((l) => l.status === "Completed").length,
    [loans]
  );

  const totalRepaidAmount = useMemo(
    () => repaymentHistory.reduce((sum, tx) => sum + (tx.amount || 0), 0),
    [repaymentHistory]
  );

  const parsedInputAmount = Number(repayAmount) || 0;
  const projectedLoanBalance = selectedRepayLoan
    ? Math.max(
        0,
        Number((selectedRepayLoan.remainingBalance - parsedInputAmount).toFixed(2))
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            My Loans &amp; Repayments
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Apply for financing, track installment schedules, and make custom or
            scheduled loan repayments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeLoans.length > 0 && (
            <button
              type="button"
              onClick={() => openRepayModal(activeLoans[0])}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1B2330] dark:bg-slate-800 px-5 text-sm font-bold text-white transition hover:bg-[#2B374B] dark:hover:bg-slate-700 cursor-pointer"
            >
              <CreditCard className="h-4 w-4 text-[#88D8BE]" />
              Repay Loan
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowApplyModal(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition hover:bg-[#73CCB0] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Apply for Loan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Active Loans
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums">
            {activeLoans.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Remaining Balance
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A] tabular-nums">
            {formatCurrency(totalRemainingDebt)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Repaid
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82] tabular-nums">
            {formatCurrency(totalRepaidAmount)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Completed Loans
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {loadingLoans ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
        </div>
      ) : loans.length === 0 ? (
        <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <Landmark className="mx-auto h-10 w-10 text-[#3C9E82]" />
          <h2 className="mt-3 text-base font-bold text-[#1B2330] dark:text-slate-100">
            No loans yet
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Apply for a Personal, Home, Auto, Business, or Education loan when
            you are ready.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {loans.map((loan) => {
            const linkedAcc = accountMap.get(loan.accountId);
            const isExpanded = expandedLoanId === loan._id;
            const totalScheduleSum = loan.repaymentSchedule.reduce(
              (s, i) => s + i.amount,
              0
            );
            const paidSoFar = Math.max(
              0,
              totalScheduleSum - (loan.remainingBalance || 0)
            );
            const progressPct =
              totalScheduleSum > 0
                ? Math.min(100, Math.round((paidSoFar / totalScheduleSum) * 100))
                : loan.status === "Completed"
                ? 100
                : 0;

            const matchingRepayments = repaymentHistory.filter(
              (tx) =>
                tx.senderAccountId === loan.accountId &&
                tx.description?.includes(`(${loan.loanType} Loan)`)
            );

            return (
              <div
                key={loan._id}
                className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 text-base font-extrabold text-[#1B2330] dark:text-slate-100">
                          <Landmark className="h-4 w-4 text-[#3C9E82]" />
                          {loan.loanType} Loan
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            loan.status === "Completed"
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : loan.status === "Active"
                              ? "bg-emerald-50 dark:bg-emerald-950/50 text-[#3C9E82]"
                              : loan.status === "Rejected"
                              ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400"
                              : loan.status === "Under Review"
                              ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                              : "bg-amber-50 dark:bg-amber-950/60 text-[#D49B1A]"
                          }`}
                        >
                          {loan.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Account:{" "}
                        <span className="font-mono font-semibold text-[#1B2330] dark:text-slate-100">
                          {linkedAcc?.accountNumber || loan.accountId}
                        </span>{" "}
                        · {loan.interestRate}% APR · {loan.durationMonths}{" "}
                        months · Applied{" "}
                        {new Date(loan.createdAt).toLocaleDateString()}
                      </p>

                      {loan.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {loan.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {loan.status === "Active" || loan.status === "Completed"
                            ? "Remaining Balance"
                            : "Requested Amount"}
                        </p>
                        <p className="text-xl font-black text-[#1B2330] dark:text-slate-100 tabular-nums">
                          {loan.status === "Active" || loan.status === "Completed"
                            ? formatCurrency(loan.remainingBalance)
                            : formatCurrency(loan.requestedAmount)}
                        </p>
                        {loan.monthlyInstallment > 0 && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            EMI: {formatCurrency(loan.monthlyInstallment)}/mo
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {loan.status === "Active" &&
                          loan.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => openRepayModal(loan)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#88D8BE] px-4 text-xs font-bold text-[#1B2330] transition hover:bg-[#73CCB0] cursor-pointer"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Repay Loan
                            </button>
                          )}

                        {loan.repaymentSchedule.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLoanId(isExpanded ? null : loan._id)
                            }
                            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isExpanded ? (
                              <>
                                Hide Schedule
                                <ChevronUp className="h-4 w-4" />
                              </>
                            ) : (
                              <>
                                Schedule &amp; History
                                <ChevronDown className="h-4 w-4" />
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {(loan.status === "Active" || loan.status === "Completed") && (
                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          Repayment Progress ({formatCurrency(paidSoFar)} paid
                          of {formatCurrency(totalScheduleSum)})
                        </span>
                        <span className="font-bold text-[#3C9E82]">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFF6F3] dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#5EBFA2] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {isExpanded && loan.repaymentSchedule.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-[#EFF6F3]/40 dark:bg-slate-800/40 p-5 sm:p-6 space-y-5">
                    <div>
                      <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5 text-[#3C9E82]" />
                        Installment Schedule
                      </h3>
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                              <th className="px-4 py-2.5">#</th>
                              <th className="px-4 py-2.5">Due Date</th>
                              <th className="px-4 py-2.5">Installment</th>
                              <th className="px-4 py-2.5">Paid</th>
                              <th className="px-4 py-2.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loan.repaymentSchedule.map((inst) => (
                              <tr key={inst.installmentNumber}>
                                <td className="px-4 py-2.5 font-bold text-[#1B2330] dark:text-slate-100">
                                  #{inst.installmentNumber}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                                  {new Date(inst.dueDate).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-2.5 font-semibold text-[#1B2330] dark:text-slate-100 tabular-nums">
                                  {formatCurrency(inst.amount)}
                                </td>
                                <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 tabular-nums">
                                  {formatCurrency(
                                    inst.paidAmount ??
                                      (inst.status === "Paid" ? inst.amount : 0)
                                  )}
                                </td>
                                <td className="px-4 py-2.5">
                                  {inst.status === "Paid" ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 font-bold text-[#3C9E82]">
                                      <CheckCircle2 className="h-3 w-3" />
                                      Paid
                                    </span>
                                  ) : (
                                    <span className="inline-flex rounded-full bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 font-bold text-[#D49B1A]">
                                      Pending
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <History className="h-3.5 w-3.5 text-[#3C9E82]" />
                        Repayment Transactions ({matchingRepayments.length})
                      </h3>
                      {matchingRepayments.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                          No repayments recorded for this loan yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                          {matchingRepayments.map((tx) => (
                            <div
                              key={tx._id}
                              className="flex items-center justify-between px-4 py-3 text-xs"
                            >
                              <div>
                                <p className="font-bold text-[#1B2330] dark:text-slate-100">
                                  {tx.description}
                                </p>
                                <p className="font-mono text-[11px] text-slate-400">
                                  {tx.transactionId} ·{" "}
                                  {new Date(tx.createdAt).toLocaleString()}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-extrabold text-[#3C9E82] tabular-nums">
                                  {formatCurrency(tx.amount)}
                                </p>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                  {tx.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {repaymentHistory.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#3C9E82]" />
              <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                Loan Repayment History
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {repaymentHistory.length} payment
              {repaymentHistory.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 bg-[#EFF6F3]/60 dark:bg-slate-800/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Transaction ID</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Paid From Account</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {repaymentHistory.map((tx) => (
                  <tr key={tx._id} className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                      {tx.transactionId}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      {tx.description}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-500 dark:text-slate-400">
                      {tx.senderAccountNumber || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-[#3C9E82] tabular-nums">
                      -{formatCurrency(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Apply for a Bank Loan
              </h2>
              <button
                type="button"
                aria-label="Close apply loan modal"
                onClick={() => setShowApplyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLoan} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Disbursement &amp; Repayment Account *
                </label>
                <select
                  required
                  aria-label="Select active disbursement account"
                  value={effectiveApplyAccountId}
                  onChange={(e) =>
                    setApplyForm({ ...applyForm, accountId: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                >
                  <option value="">Select active account...</option>
                  {activeAccounts.map((acc) => (
                    <option key={acc._id} value={acc._id}>
                      {acc.accountType} ({acc.accountNumber}) —{" "}
                      {formatCurrency(acc.balance)}
                    </option>
                  ))}
                </select>
                {activeAccounts.length === 0 && (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                    You need an Active bank account before applying for a loan.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Loan Type *
                  </label>
                  <select
                    aria-label="Select loan type"
                    value={applyForm.loanType}
                    onChange={(e) =>
                      setApplyForm({
                        ...applyForm,
                        loanType: e.target.value as LoanRecord["loanType"],
                      })
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                  >
                    <option value="Personal">Personal (10.5% APR)</option>
                    <option value="Home">Home (7.2% APR)</option>
                    <option value="Auto">Auto (8.5% APR)</option>
                    <option value="Business">Business (11.0% APR)</option>
                    <option value="Education">Education (6.5% APR)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Duration (Months) *
                  </label>
                  <select
                    aria-label="Select loan duration in months"
                    value={applyForm.durationMonths}
                    onChange={(e) =>
                      setApplyForm({
                        ...applyForm,
                        durationMonths: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                  >
                    <option value="6">6 Months</option>
                    <option value="12">12 Months</option>
                    <option value="24">24 Months</option>
                    <option value="36">36 Months</option>
                    <option value="48">48 Months</option>
                    <option value="60">60 Months</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Requested Amount (USD) *
                  </label>
                  <input
                    type="number"
                    required
                    min="100"
                    step="0.01"
                    aria-label="Requested loan amount"
                    value={applyForm.requestedAmount}
                    onChange={(e) =>
                      setApplyForm({
                        ...applyForm,
                        requestedAmount: e.target.value,
                      })
                    }
                    placeholder="e.g. 5000"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Monthly Income (USD) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    aria-label="Monthly income"
                    value={applyForm.monthlyIncome}
                    onChange={(e) =>
                      setApplyForm({
                        ...applyForm,
                        monthlyIncome: e.target.value,
                      })
                    }
                    placeholder="e.g. 3200"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Employment Status *
                </label>
                <select
                  aria-label="Employment status"
                  value={applyForm.employmentStatus}
                  onChange={(e) =>
                    setApplyForm({
                      ...applyForm,
                      employmentStatus: e.target.value,
                    })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                >
                  <option value="Salaried">Salaried</option>
                  <option value="Self-Employed">Self-Employed</option>
                  <option value="Business Owner">Business Owner</option>
                  <option value="Student">Student</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Purpose / Description
                </label>
                <textarea
                  rows={2}
                  aria-label="Loan purpose description"
                  value={applyForm.description}
                  onChange={(e) =>
                    setApplyForm({ ...applyForm, description: e.target.value })
                  }
                  placeholder="Briefly describe how the loan will be used..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 p-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              {estimatedEmi > 0 && (
                <div className="flex items-center justify-between rounded-xl bg-[#EFF6F3] dark:bg-slate-800 px-4 py-3 text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Estimated Monthly Installment
                  </span>
                  <span className="text-sm font-extrabold text-[#3C9E82]">
                    {formatCurrency(estimatedEmi)} / mo
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isApplying || activeAccounts.length === 0}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isApplying ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRepayLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-[#3C9E82]" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Repay Loan
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close repay loan modal"
                onClick={() => dispatch(setSelectedLoanId(null))}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRepayment} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Select Active Loan *
                </label>
                <select
                  aria-label="Select active loan to repay"
                  value={selectedRepayLoan._id}
                  onChange={(e) => handleSelectLoanInModal(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                >
                  {activeLoans.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.loanType} Loan — Remaining:{" "}
                      {formatCurrency(l.remainingBalance)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Linked Repayment Account
                  </span>
                  <span className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                    {linkedRepayAccount?.accountNumber ||
                      selectedRepayLoan.accountId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Wallet className="h-3.5 w-3.5 text-[#3C9E82]" />
                    Available Account Balance
                  </span>
                  <span className="font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(linkedRepayAccount?.balance || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/70 dark:border-slate-700 pt-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Current Remaining Loan
                  </span>
                  <span className="text-sm font-black text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(selectedRepayLoan.remainingBalance)}
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Repayment Amount (USD) *
                  </label>
                  {nextInstallmentForSelected && (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Next Installment #
                      {nextInstallmentForSelected.installmentNumber}
                    </span>
                  )}
                </div>

                <input
                  type="number"
                  required
                  min="0.01"
                  max={selectedRepayLoan.remainingBalance}
                  step="0.01"
                  aria-label="Loan repayment amount"
                  value={repayAmount}
                  onChange={(e) => setRepayAmount(e.target.value)}
                  placeholder="Enter repayment amount"
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm font-bold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />

                <div className="mt-2 flex flex-wrap gap-2">
                  {nextDueAmount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRepayAmount(
                          String(
                            Math.min(
                              nextDueAmount,
                              selectedRepayLoan.remainingBalance
                            )
                          )
                        )
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                    >
                      Next Installment (
                      {formatCurrency(
                        Math.min(
                          nextDueAmount,
                          selectedRepayLoan.remainingBalance
                        )
                      )}
                      )
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setRepayAmount(String(selectedRepayLoan.remainingBalance))
                    }
                    className="rounded-lg border border-[#88D8BE] bg-[#EFF6F3] dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-[#3C9E82] hover:bg-[#88D8BE]/30 cursor-pointer"
                  >
                    Pay Full Remaining (
                    {formatCurrency(selectedRepayLoan.remainingBalance)})
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#3C9E82]" />
                  Transaction PIN {hasTransactionPin ? "*" : "(Optional)"}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required={hasTransactionPin}
                  aria-label="Transaction PIN"
                  value={repayPin}
                  onChange={(e) => setRepayPin(e.target.value.replace(/\D/g, ""))}
                  placeholder={
                    hasTransactionPin
                      ? "Enter your 4–6 digit PIN"
                      : "Optional unless PIN is configured"
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <TwoFactorOtpBox
                enabled={twoFactorEnabled}
                purpose="Loan Repayment"
                value={repayTwoFactorCode}
                onChange={setRepayTwoFactorCode}
              />

              {parsedInputAmount > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Remaining Loan Balance After Payment
                    </span>
                    <span className="font-extrabold text-[#1B2330] dark:text-slate-100">
                      {formatCurrency(projectedLoanBalance)}
                    </span>
                  </div>
                  {projectedLoanBalance === 0 && (
                    <p className="flex items-center gap-1 font-bold text-[#3C9E82]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      This payment will mark the loan as Completed!
                    </p>
                  )}
                  {linkedRepayAccount &&
                    parsedInputAmount > linkedRepayAccount.balance && (
                      <p className="flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Amount exceeds your available account balance.
                      </p>
                    )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => dispatch(setSelectedLoanId(null))}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isRepaying ||
                    parsedInputAmount <= 0 ||
                    Boolean(
                      linkedRepayAccount &&
                        parsedInputAmount > linkedRepayAccount.balance
                    )
                  }
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isRepaying ? "Processing..." : "Confirm Repayment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}