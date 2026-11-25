"use client";

import React, { useState } from "react";
import {
  Settings,
  ShieldAlert,
  Save,
  RefreshCw,
  Percent,
  Wallet,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} from "@/store/api/adminApi";

interface BankSettingsForm {
  defaultDailyTransferLimit: string;
  defaultMaxSingleTransaction: string;
  defaultMinBalance: string;
  largeTransactionAlertThreshold: string;
  transferFeePercent: string;
}

export default function AdminSettingsPage() {
  const {
    data: settings,
    isLoading,
    isFetching,
    refetch,
  } = useGetAdminSettingsQuery();

  const [updateAdminSettings, { isLoading: isSaving }] =
    useUpdateAdminSettingsMutation();

  const [draft, setDraft] = useState<Partial<BankSettingsForm>>({});
  const [applyToExisting, setApplyToExisting] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const form: BankSettingsForm = {
    defaultDailyTransferLimit:
      draft.defaultDailyTransferLimit ??
      String(settings?.defaultDailyTransferLimit ?? 10000),
    defaultMaxSingleTransaction:
      draft.defaultMaxSingleTransaction ??
      String(settings?.defaultMaxSingleTransaction ?? 5000),
    defaultMinBalance:
      draft.defaultMinBalance ?? String(settings?.defaultMinBalance ?? 50),
    largeTransactionAlertThreshold:
      draft.largeTransactionAlertThreshold ??
      String(settings?.largeTransactionAlertThreshold ?? 4000),
    transferFeePercent:
      draft.transferFeePercent ?? String(settings?.transferFeePercent ?? 0),
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const fee = Number(form.transferFeePercent);
    if (!Number.isFinite(fee) || fee < 0 || fee > 10) {
      toast.error("Transfer fee must be between 0% and 10%.");
      return;
    }
    setConfirmOpen(true);
  };

  const executeSave = async () => {
    try {
      const res = await updateAdminSettings({
        defaultDailyTransferLimit: Number(form.defaultDailyTransferLimit),
        defaultMaxSingleTransaction: Number(form.defaultMaxSingleTransaction),
        defaultMinBalance: Number(form.defaultMinBalance),
        largeTransactionAlertThreshold: Number(
          form.largeTransactionAlertThreshold
        ),
        transferFeePercent: Number(form.transferFeePercent),
        applyToExistingAccounts: applyToExisting,
      }).unwrap();

      setDraft({});
      toast.success(res.message || "Bank-wide settings updated.");
    } catch (err) {
      const msg =
        err && typeof err === "object" && "data" in err
          ? (err.data as { message?: string })?.message
          : undefined;
      toast.error(msg || "Could not save settings.");
    } finally {
      setConfirmOpen(false);
    }
  };

  const sampleFeeOnThousand = (
    (1000 * (Number(form.transferFeePercent) || 0)) /
    100
  ).toFixed(2);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Bank Policies &amp; System Limits
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Configure daily transfer limits, single-transaction caps, minimum
            balances, transfer fees, and fraud detection thresholds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraft({});
            void refetch();
          }}
          disabled={isFetching}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Reload
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Default Account Limits */}
            <div className="space-y-4 rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6F3] dark:bg-emerald-950/60 text-[#3C9E82] dark:text-emerald-400">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#1B2330] dark:text-slate-100">
                    Transaction &amp; Balance Limits
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Enforced automatically during transfers and withdrawals.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Daily Transfer Limit (USD)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  aria-label="Daily transfer limit"
                  value={form.defaultDailyTransferLimit}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultDailyTransferLimit: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Maximum Single Transfer (USD)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  aria-label="Maximum single transfer limit"
                  value={form.defaultMaxSingleTransaction}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultMaxSingleTransaction: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Minimum Account Balance (USD)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  aria-label="Minimum account balance"
                  value={form.defaultMinBalance}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      defaultMinBalance: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 p-3 text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={applyToExisting}
                  onChange={(e) => setApplyToExisting(e.target.checked)}
                  className="accent-[#3C9E82]"
                />
                Apply updated transfer limits &amp; minimum balance to all
                existing bank accounts immediately
              </label>
            </div>

            {/* Fees & Fraud Monitoring */}
            <div className="space-y-4 rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/60 text-[#D49B1A]">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#1B2330] dark:text-slate-100">
                    Transfer Fees &amp; Fraud Alerts
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Controls real-time fund transfer fees and automatic
                    flagging.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Large Transaction Alert Threshold (USD)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  aria-label="Large transaction alert threshold"
                  value={form.largeTransactionAlertThreshold}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      largeTransactionAlertThreshold: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  Any transfer at or above this amount is automatically flagged
                  as suspicious for Admin/Staff review.
                </p>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  <Percent className="h-3.5 w-3.5 text-[#3C9E82]" />
                  Fund Transfer Fee Percentage (0% – 10%)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="10"
                  step="0.01"
                  aria-label="Fund transfer fee percentage"
                  value={form.transferFeePercent}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      transferFeePercent: e.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
                <div className="mt-3 rounded-xl bg-[#EFF6F3] dark:bg-slate-800 p-3 text-xs text-[#1B2330] dark:text-slate-200">
                  Live Preview: Sending{" "}
                  <span className="font-bold">$1,000.00</span> charges a fee of{" "}
                  <span className="font-extrabold text-[#3C9E82] dark:text-emerald-400">
                    ${sampleFeeOnThousand}
                  </span>
                  .
                </div>
              </div>
            </div>
          </div>

          {/* Save Bar */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Settings className="h-4 w-4 text-[#3C9E82]" />
              <span>
                {settings?.updatedAt
                  ? `Last updated: ${new Date(settings.updatedAt).toLocaleString()}`
                  : "Using global policy settings"}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#88D8BE] px-6 text-sm font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Saving Policies..." : "Save Bank Settings"}
            </button>
          </div>
        </form>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        title="Save Bank-Wide Policies?"
        description={
          applyToExisting
            ? `This will update global bank policies (Daily Limit: $${form.defaultDailyTransferLimit}, Max Tx: $${form.defaultMaxSingleTransaction}, Fee: ${form.transferFeePercent}%) and immediately overwrite limits on all existing customer bank accounts.`
            : `This will update default limits for new accounts, transfer fees (${form.transferFeePercent}%), and fraud alert thresholds ($${form.largeTransactionAlertThreshold}).`
        }
        confirmLabel="Apply Settings"
        tone={applyToExisting ? "danger" : "primary"}
        loading={isSaving}
        onConfirm={executeSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}