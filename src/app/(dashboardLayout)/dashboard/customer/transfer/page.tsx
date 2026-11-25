"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Send,
  ShieldCheck,
  Lock,
  CheckCircle2,
  KeyRound,
  ArrowRight,
  AlertCircle,
  Download,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import TwoFactorOtpBox from "@/components/TwoFactorOtpBox";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  useGetAccountsQuery,
  useGetUserProfileQuery,
  useSubmitTransferMutation,
  useUpdateTransactionPinMutation,
} from "@/store/api/finovaApi";
import { clearLastTransferReceipt } from "@/store/features/transactions/transactionsSlice";
import { downloadTransferReceiptPdf } from "@/lib/pdfExport";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    val || 0
  );

export default function CustomerTransferPage() {
  const dispatch = useAppDispatch();
  const { data: accountsRes, isLoading: loadingAccounts } =
    useGetAccountsQuery({ status: "Active" });
  const { data: profileRes } = useGetUserProfileQuery();
  const [submitTransfer, { isLoading: submitting }] = useSubmitTransferMutation();
  const [updateTransactionPin, { isLoading: savingPin }] =
    useUpdateTransactionPinMutation();

  const receipt = useAppSelector(
    (state) => state.transactions.lastTransferReceipt
  );

  const accounts = accountsRes?.data || [];
  const hasPin = profileRes ? Boolean(profileRes.user?.hasTransactionPin) : null;
  const twoFactorEnabled = Boolean(profileRes?.user?.twoFactorEnabled);

  const [transferMode, setTransferMode] = useState<"external" | "own">(
    "external"
  );
  const [senderAccountId, setSenderAccountId] = useState("");
  const [recipientAccountNumber, setRecipientAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [transactionPin, setTransactionPin] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const effectiveSenderId = senderAccountId || accounts[0]?._id || "";
  const selectedAccount = accounts.find((a) => a._id === effectiveSenderId);
  const ownDestinationAccounts = accounts.filter(
    (a) => a._id !== effectiveSenderId
  );

  const handleModeSwitch = (mode: "external" | "own") => {
    setTransferMode(mode);
    if (mode === "own") {
      setRecipientAccountNumber(ownDestinationAccounts[0]?.accountNumber || "");
    } else {
      setRecipientAccountNumber("");
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin)) {
      toast.error("Transaction PIN must be 4 to 6 digits.");
      return;
    }

    try {
      await updateTransactionPin({ newPin }).unwrap();
      toast.success("Transaction PIN saved!");
      setTransactionPin(newPin);
      setNewPin("");
      setShowPinSetup(false);
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not update Transaction PIN.";
      toast.error(msg);
    }
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!effectiveSenderId || !recipientAccountNumber.trim()) {
      toast.error("Select your source account and recipient account.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid positive transfer amount.");
      return;
    }
    if (selectedAccount) {
      if (selectedAccount.accountNumber === recipientAccountNumber.trim()) {
        toast.error("Cannot transfer funds to the same account.");
        return;
      }
      if (numericAmount > selectedAccount.maxSingleTransaction) {
        toast.error(
          `Amount exceeds single transaction limit (${formatCurrency(
            selectedAccount.maxSingleTransaction
          )}).`
        );
        return;
      }
      if (selectedAccount.balance - numericAmount < selectedAccount.minBalance) {
        toast.error(
          `Insufficient available balance (minimum balance ${formatCurrency(
            selectedAccount.minBalance
          )} must remain).`
        );
        return;
      }
    }
    if (!transactionPin.trim()) {
      toast.error("Enter your Transaction PIN.");
      return;
    }
    if (twoFactorEnabled && !/^\d{6}$/.test(twoFactorCode.trim())) {
      toast.error("Enter your 6-digit 2FA verification code.");
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmTransfer = async () => {
    const numericAmount = Number(amount);
    dispatch(clearLastTransferReceipt());
    try {
      await submitTransfer({
        senderAccountId: effectiveSenderId,
        recipientAccountNumber: recipientAccountNumber.trim(),
        amount: numericAmount,
        description: description.trim() || "Fund Transfer",
        transactionPin: transactionPin.trim(),
        ...(twoFactorEnabled ? { twoFactorCode: twoFactorCode.trim() } : {}),
        idempotencyKey: crypto.randomUUID(),
      }).unwrap();

      toast.success("Fund transfer completed!");
      setAmount("");
      setDescription("");
      setTransactionPin("");
      setTwoFactorCode("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Fund transfer failed.";
      if (msg.toLowerCase().includes("set a transaction pin")) {
        setShowPinSetup(true);
      }
      toast.error(msg);
    } finally {
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Fund Transfer"
        description={`Send ${formatCurrency(Number(amount || 0))} from #${
          selectedAccount?.accountNumber || ""
        } to account #${recipientAccountNumber.trim()}? This atomic transfer executes immediately.`}
        confirmLabel="Confirm & Send"
        loading={submitting}
        onConfirm={handleConfirmTransfer}
        onCancel={() => setConfirmOpen(false)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Fund Transfer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Transfer funds between your own Finova accounts or send money
            instantly to another customer.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPinSetup((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.1] dark:border-slate-700 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-[#EFF6F3] dark:hover:bg-slate-800 transition-colors cursor-pointer w-fit"
        >
          <KeyRound className="w-3.5 h-3.5 text-[#3C9E82]" />
          {showPinSetup ? "Hide PIN Setup" : "Set / Update PIN"}
        </button>
      </div>

      {hasPin === false && !showPinSetup && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-5 py-3.5 flex items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Set a 4–6 digit Transaction PIN before authorizing transfers.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowPinSetup(true)}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Set PIN Now
          </button>
        </div>
      )}

      {(showPinSetup || hasPin === false) && (
        <form
          onSubmit={handleSetPin}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-[#5EBFA2]/50 p-5 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1 space-y-1">
            <label className="text-xs font-semibold text-[#1B2330] dark:text-slate-200">
              New 4–6 Digit Transaction PIN
            </label>
            <input
              type="password"
              aria-label="New 4 to 6 digit transaction PIN"
              maxLength={6}
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              placeholder="e.g. 1234"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 px-3.5 py-2.5 text-sm outline-none focus:border-[#5EBFA2]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPin}
            className="px-5 py-2.5 rounded-full bg-[#1B2330] dark:bg-[#88D8BE] text-white dark:text-[#1B2330] text-xs font-bold hover:opacity-90 transition cursor-pointer disabled:opacity-50"
          >
            {savingPin ? "Saving..." : "Save Transaction PIN"}
          </button>
        </form>
      )}

      {receipt && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#5EBFA2] p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#3C9E82] font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Transfer Successful
            </div>
            <span className="rounded-full bg-[#EFF6F3] dark:bg-slate-800 px-3 py-1 text-xs font-bold text-[#3C9E82]">
              {receipt.status || "Completed"}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <p className="text-3xl font-black text-[#1B2330] dark:text-slate-100 tabular-nums">
              {formatCurrency(receipt.amount)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transaction ID:{" "}
              <span className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                {receipt.transactionId}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#EFF6F3]/60 dark:bg-slate-800/70 p-3.5">
              <span className="text-slate-500 dark:text-slate-400 block">
                Sender: {receipt.senderName || "You"} (#
                {receipt.senderAccountNumber})
              </span>
              <span className="mt-1 inline-block text-sm font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                −{formatCurrency(receipt.amount + (receipt.fee || 0))}
              </span>
              {receipt.senderBalanceAfter !== undefined && (
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Updated Balance: {formatCurrency(receipt.senderBalanceAfter)}
                </span>
              )}
            </div>

            <div className="rounded-xl bg-[#EFF6F3]/60 dark:bg-slate-800/70 p-3.5">
              <span className="text-slate-500 dark:text-slate-400 block">
                Receiver: {receipt.receiverName || "Recipient"} (#
                {receipt.receiverAccountNumber})
              </span>
              <span className="mt-1 inline-block text-sm font-extrabold text-[#3C9E82] tabular-nums">
                +{formatCurrency(receipt.amount)}
              </span>
              {receipt.fee > 0 && (
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Transfer Fee: {formatCurrency(receipt.fee)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => downloadTransferReceiptPdf(receipt)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] px-4 py-2 text-xs font-bold text-[#1B2330] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF Receipt
            </button>

            <Link
              href="/dashboard/customer/transactions"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3C9E82] hover:underline"
            >
              View in Transaction History
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      <form
        onSubmit={handleOpenConfirm}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 sm:p-8 space-y-5 max-w-2xl"
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleModeSwitch("external")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              transferMode === "external"
                ? "bg-[#1B2330] dark:bg-[#88D8BE] text-white dark:text-[#1B2330]"
                : "bg-[#EFF6F3] dark:bg-slate-800 text-[#1B2330] dark:text-slate-200 hover:bg-[#88D8BE]/40"
            }`}
          >
            To Another Customer
          </button>
          <button
            type="button"
            disabled={accounts.length < 2}
            onClick={() => handleModeSwitch("own")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              transferMode === "own"
                ? "bg-[#1B2330] dark:bg-[#88D8BE] text-white dark:text-[#1B2330]"
                : "bg-[#EFF6F3] dark:bg-slate-800 text-[#1B2330] dark:text-slate-200 hover:bg-[#88D8BE]/40"
            }`}
          >
            Between My Own Accounts{" "}
            {accounts.length < 2 ? "(Need 2+ accounts)" : ""}
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
            From Account
          </label>
          <select
            aria-label="Source account"
            value={effectiveSenderId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSenderAccountId(nextId);
              if (transferMode === "own") {
                const other = accounts.find((a) => a._id !== nextId);
                setRecipientAccountNumber(other?.accountNumber || "");
              }
            }}
            disabled={loadingAccounts}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
          >
            {accounts.length === 0 ? (
              <option value="">No active accounts found</option>
            ) : (
              accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  {acc.accountType} ({acc.accountNumber}) — Balance:{" "}
                  {formatCurrency(acc.balance)}
                </option>
              ))
            )}
          </select>
          {selectedAccount && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Daily limit: {formatCurrency(selectedAccount.dailyTransferLimit)}{" "}
              · Single max:{" "}
              {formatCurrency(selectedAccount.maxSingleTransaction)} · Min
              balance: {formatCurrency(selectedAccount.minBalance)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              {transferMode === "own"
                ? "Destination (Own Account)"
                : "Recipient Account Number"}
            </label>
            {transferMode === "own" ? (
              <select
                aria-label="Destination own account"
                value={recipientAccountNumber}
                onChange={(e) => setRecipientAccountNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
              >
                {ownDestinationAccounts.length === 0 ? (
                  <option value="">No other active accounts</option>
                ) : (
                  ownDestinationAccounts.map((acc) => (
                    <option key={acc._id} value={acc.accountNumber}>
                      {acc.accountType} ({acc.accountNumber}) —{" "}
                      {formatCurrency(acc.balance)}
                    </option>
                  ))
                )}
              </select>
            ) : (
              <input
                type="text"
                aria-label="Recipient account number"
                required
                value={recipientAccountNumber}
                onChange={(e) => setRecipientAccountNumber(e.target.value)}
                placeholder="e.g. 901482910421"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
              Transfer Amount (USD)
            </label>
            <input
              type="number"
              aria-label="Transfer amount"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-bold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300">
            Description
          </label>
          <input
            type="text"
            aria-label="Transfer description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Personal transfer, rent, or invoice payment"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#1B2330]/80 dark:text-slate-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#3C9E82]" />
            Transaction PIN
          </label>
          <input
            type="password"
            aria-label="Transaction PIN"
            maxLength={6}
            required
            value={transactionPin}
            onChange={(e) => setTransactionPin(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter 4–6 digit PIN"
            className="w-full sm:w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
          />
        </div>

        <TwoFactorOtpBox
          enabled={twoFactorEnabled}
          purpose="Fund Transfer"
          value={twoFactorCode}
          onChange={setTwoFactorCode}
        />

        <div className="flex items-center justify-between pt-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#3C9E82]" />
            {twoFactorEnabled
              ? "PIN + 2FA protected atomic transfer"
              : "Atomic PIN-verified instant transfer"}
          </span>

          <button
            type="submit"
            disabled={submitting || accounts.length === 0}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] text-sm font-bold text-[#1B2330] transition cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {submitting ? "Processing..." : "Send Money"}
          </button>
        </div>
      </form>
    </div>
  );
}