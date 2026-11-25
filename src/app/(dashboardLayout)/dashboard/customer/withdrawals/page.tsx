"use client";

import React, { useState } from "react";
import {
  ArrowUpCircle,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import TwoFactorOtpBox from "@/components/TwoFactorOtpBox";
import {
  useGetAccountsQuery,
  useGetRequestsQuery,
  useGetUserProfileQuery,
  useSubmitRequestMutation,
} from "@/store/api/finovaApi";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    val || 0
  );

export default function CustomerWithdrawalsPage() {
  const { data: accountsRes, isLoading: loadingAcc, refetch: refetchAcc } =
    useGetAccountsQuery({ status: "Active" });
  const { data: requestsRes, isLoading: loadingReq, refetch: refetchReq } =
    useGetRequestsQuery({ type: "Withdrawal" });
  const { data: profileRes } = useGetUserProfileQuery();
  const [submitRequest, { isLoading: submitting }] = useSubmitRequestMutation();

  const accounts = accountsRes?.data || [];
  const requests = requestsRes?.data || [];
  const loading = loadingAcc || loadingReq;
  const twoFactorEnabled = Boolean(profileRes?.user?.twoFactorEnabled);

  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const effectiveAccountId = selectedAccountId || accounts[0]?._id || "";
  const selectedAccount = accounts.find((a) => a._id === effectiveAccountId);
  const numericAmount = Number(amount);
  const hasValidPreview = Number.isFinite(numericAmount) && numericAmount > 0;
  const projectedBalance =
    selectedAccount && hasValidPreview
      ? selectedAccount.balance - numericAmount
      : selectedAccount?.balance ?? 0;
  const exceedsMinBalance =
    Boolean(selectedAccount && hasValidPreview) &&
    projectedBalance < (selectedAccount?.minBalance ?? 0);

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAccountId || !hasValidPreview) {
      toast.error(
        "Select an active account and enter a positive withdrawal amount."
      );
      return;
    }
    if (
      selectedAccount &&
      selectedAccount.balance - numericAmount < selectedAccount.minBalance
    ) {
      toast.error(
        `Insufficient available balance (minimum required balance: ${formatCurrency(
          selectedAccount.minBalance
        )}).`
      );
      return;
    }
    if (twoFactorEnabled && !/^\d{6}$/.test(twoFactorCode.trim())) {
      toast.error("Enter your 6-digit 2FA verification code.");
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmWithdraw = async () => {
    try {
      await submitRequest({
        accountId: effectiveAccountId,
        type: "Withdrawal",
        amount: numericAmount,
        description: description.trim() || "Personal withdrawal",
        ...(twoFactorEnabled ? { twoFactorCode: twoFactorCode.trim() } : {}),
        idempotencyKey: crypto.randomUUID(),
      }).unwrap();

      toast.success("Withdrawal request submitted and pending review.");
      setAmount("");
      setDescription("");
      setTwoFactorCode("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not submit withdrawal request.";
      toast.error(msg);
    } finally {
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Withdrawal Request"
        description={`Request withdrawal of ${formatCurrency(
          numericAmount
        )} from ${selectedAccount?.accountType || "Account"} (#${
          selectedAccount?.accountNumber || ""
        })? Remaining balance after approval will be ${formatCurrency(
          projectedBalance
        )}.`}
        confirmLabel="Submit Withdrawal"
        loading={submitting}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => setConfirmOpen(false)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100 flex items-center gap-2.5">
            <ArrowUpCircle className="w-6 h-6 text-[#3C9E82]" />
            Withdrawal Requests
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Request a withdrawal from an active account. Staff verifies and
            Admin authorizes balance deduction.
          </p>
        </div>

        <button
          type="button"
          aria-label="Refresh withdrawal history"
          onClick={() => {
            refetchAcc();
            refetchReq();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleOpenConfirm}
          className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-4 h-fit"
        >
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
            New Withdrawal Request
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Source Account
            </label>
            <select
              aria-label="Source bank account"
              value={effectiveAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
            >
              {accounts.length === 0 ? (
                <option value="">No active accounts</option>
              ) : (
                accounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountType} ({acc.accountNumber}) —{" "}
                    {formatCurrency(acc.balance)}
                  </option>
                ))
              )}
            </select>
            {selectedAccount && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Available: {formatCurrency(selectedAccount.balance)} · Min
                balance: {formatCurrency(selectedAccount.minBalance)}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Amount (USD)
            </label>
            <input
              type="number"
              aria-label="Withdrawal amount"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250.00"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              aria-label="Withdrawal description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Personal expenses, cash withdrawal..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900 resize-none"
            />
          </div>

          {selectedAccount && (
            <div className="rounded-xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 border border-[#1B2330]/[0.06] dark:border-slate-700 p-3.5 space-y-1.5 text-xs">
              <p className="font-bold text-[#1B2330] dark:text-slate-100">
                Balance Calculation Preview
              </p>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Current Balance</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(selectedAccount.balance)}
                </span>
              </div>
              <div className="flex justify-between text-rose-600 dark:text-rose-400">
                <span>Requested Withdrawal</span>
                <span className="font-semibold tabular-nums">
                  −{formatCurrency(hasValidPreview ? numericAmount : 0)}
                </span>
              </div>
              <div className="border-t border-slate-200/80 dark:border-slate-700 pt-1.5 flex justify-between font-bold text-[#1B2330] dark:text-slate-100">
                <span>Balance After Approval</span>
                <span
                  className={`tabular-nums ${
                    exceedsMinBalance ? "text-rose-600 dark:text-rose-400" : "text-[#3C9E82]"
                  }`}
                >
                  {formatCurrency(projectedBalance)}
                </span>
              </div>
              {exceedsMinBalance && (
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 pt-0.5">
                  Exceeds withdrawable funds (must keep{" "}
                  {formatCurrency(selectedAccount.minBalance)} minimum balance).
                </p>
              )}
            </div>
          )}

          <TwoFactorOtpBox
            enabled={twoFactorEnabled}
            purpose="Withdrawal Request"
            value={twoFactorCode}
            onChange={setTwoFactorCode}
          />

          <button
            type="submit"
            disabled={submitting || accounts.length === 0 || exceedsMinBalance}
            className="w-full h-11 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] text-sm font-bold text-[#1B2330] transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Withdrawal Request"}
          </button>
        </form>

        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
            Your Withdrawal History
          </h2>

          {loading ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading withdrawal history...
            </p>
          ) : requests.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No withdrawal requests submitted yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {requests.map((req) => (
                <div
                  key={req._id}
                  className="rounded-xl bg-[#EFF6F3]/50 dark:bg-slate-800/70 px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                        Account #{req.accountNumber}
                      </p>
                      {req.requestCode && (
                        <span className="font-mono text-[10px] font-semibold text-slate-400">
                          {req.requestCode}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {req.description} ·{" "}
                      {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                    {(req.reviewNote || req.staffNote) && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                        Note: {req.reviewNote || req.staffNote}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      −{formatCurrency(req.amount)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        req.status === "Approved"
                          ? "text-[#3C9E82]"
                          : req.status === "Rejected"
                          ? "text-rose-600 dark:text-rose-400"
                          : req.status === "Under Review"
                          ? "text-sky-600 dark:text-sky-400"
                          : "text-[#D49B1A]"
                      }`}
                    >
                      {req.status === "Approved" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : req.status === "Rejected" ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {req.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}