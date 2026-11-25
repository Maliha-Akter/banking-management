"use client";

import React, { useState } from "react";
import {
  ArrowDownCircle,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAccountsQuery,
  useGetRequestsQuery,
  useSubmitRequestMutation,
} from "@/store/api/finovaApi";

export default function CustomerDepositsPage() {
  const { data: accountsRes, isLoading: loadingAccounts, refetch: refetchAcc } =
    useGetAccountsQuery({ status: "Active" });
  const { data: requestsRes, isLoading: loadingRequests, refetch: refetchReq } =
    useGetRequestsQuery({ type: "Deposit" });
  const [submitRequest, { isLoading: submitting }] = useSubmitRequestMutation();

  const accounts = accountsRes?.data || [];
  const requests = requestsRes?.data || [];
  const loading = loadingAccounts || loadingRequests;

  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const effectiveAccountId = selectedAccountId || accounts[0]?._id || "";
  const selectedAccount =
    accounts.find((a) => a._id === effectiveAccountId) || null;
  const parsedAmount = Number(amount);
  const hasValidPreview =
    Boolean(selectedAccount) &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0;

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAccountId || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error("Select an active account and enter a positive deposit amount.");
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmDeposit = async () => {
    try {
      await submitRequest({
        accountId: effectiveAccountId,
        type: "Deposit",
        amount: parsedAmount,
        description: description.trim() || "Cash deposit",
        idempotencyKey: crypto.randomUUID(),
      }).unwrap();

      toast.success(
        "Deposit request submitted. Balance will update after approval."
      );
      setAmount("");
      setDescription("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not submit deposit request.";
      toast.error(msg);
    } finally {
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Deposit Request"
        description={`Submit a deposit request of $${parsedAmount.toLocaleString()} for ${
          selectedAccount?.accountType || "Account"
        } (#${selectedAccount?.accountNumber || ""})? Your balance will update once Staff & Admin approve.`}
        confirmLabel="Submit Deposit"
        loading={submitting}
        onConfirm={handleConfirmDeposit}
        onCancel={() => setConfirmOpen(false)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100 flex items-center gap-2.5">
            <ArrowDownCircle className="w-6 h-6 text-[#3C9E82]" />
            Deposit Requests
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Submit a deposit request; your balance stays unchanged until reviewed
            by Staff and approved by Admin.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            refetchAcc();
            refetchReq();
          }}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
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
            New Deposit Request
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Select Account
            </label>
            <select
              aria-label="Target bank account"
              value={effectiveAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
            >
              {accounts.length === 0 ? (
                <option value="">No active accounts</option>
              ) : (
                accounts.map((acc) => (
                  <option key={acc._id} value={acc._id}>
                    {acc.accountType} ({acc.accountNumber}) — $
                    {acc.balance.toLocaleString()}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Amount (USD)
            </label>
            <input
              type="number"
              aria-label="Deposit amount"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="10000"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Description
            </label>
            <textarea
              rows={3}
              aria-label="Deposit description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cash deposit"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900 resize-none"
            />
          </div>

          {hasValidPreview && selectedAccount && (
            <div className="rounded-xl bg-[#EFF6F3] dark:bg-slate-800 p-3 text-xs space-y-1">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Current balance</span>
                <span className="font-bold text-[#1B2330] dark:text-slate-100">
                  ${selectedAccount.balance.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-[#3C9E82]">
                <span>After approval</span>
                <span className="font-extrabold">
                  ${(selectedAccount.balance + parsedAmount).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || accounts.length === 0}
            className="w-full h-11 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] text-sm font-bold text-[#1B2330] transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </form>

        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
            Your Deposit History
          </h2>

          {loading ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Loading deposit history...
            </p>
          ) : requests.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No deposit requests submitted yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {requests.map((req) => (
                <div
                  key={req._id}
                  className="rounded-xl bg-[#EFF6F3]/50 dark:bg-slate-800/70 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                      {req.requestCode ? `${req.requestCode} · ` : ""}
                      Account #{req.accountNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {req.description} ·{" "}
                      {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                    {(req.reviewNote || req.staffNote) && (
                      <p className="text-[11px] text-[#3C9E82] mt-0.5">
                        Note: {req.reviewNote || req.staffNote}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      +${req.amount.toLocaleString()}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        req.status === "Approved"
                          ? "text-[#3C9E82]"
                          : req.status === "Rejected"
                          ? "text-red-600 dark:text-rose-400"
                          : req.status === "Under Review"
                          ? "text-sky-700 dark:text-sky-400"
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