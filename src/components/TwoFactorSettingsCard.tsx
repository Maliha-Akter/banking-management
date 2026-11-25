"use client";

import React, { useState } from "react";
import { ShieldCheck, Lock } from "lucide-react";
import { toast } from "react-toastify";
import {
  useGetUserProfileQuery,
  useToggleTwoFactorMutation,
} from "@/store/api/finovaApi";

export default function TwoFactorSettingsCard() {
  const { data: profileRes } = useGetUserProfileQuery();
  const [toggleTwoFactor, { isLoading }] = useToggleTwoFactorMutation();
  const [pin, setPin] = useState("");

  const hasTransactionPin = Boolean(profileRes?.user?.hasTransactionPin);
  const twoFactorEnabled = Boolean(profileRes?.user?.twoFactorEnabled);

  const handleToggle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasTransactionPin) {
      toast.error("Please set a Transaction PIN above first.");
      return;
    }
    if (!/^\d{4,6}$/.test(pin.trim())) {
      toast.error("Enter your 4–6 digit Transaction PIN to confirm.");
      return;
    }

    try {
      const nextState = !twoFactorEnabled;
      const res = await toggleTwoFactor({
        enabled: nextState,
        transactionPin: pin.trim(),
      }).unwrap();
      toast.success(res.message);
      setPin("");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Could not update Two-Factor Authentication setting.";
      toast.error(msg);
    }
  };

  return (
    <form
      onSubmit={handleToggle}
      className="rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8 space-y-5"
    >
      <div className="flex flex-col gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={18} className="text-[#3C9E82]" />
          <div>
            <h3 className="text-base font-bold text-[#1B2330] dark:text-slate-100">
              Two-Factor Authentication (2FA)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Require a single-use 6-digit verification code on transfers,
              withdrawals, and loan repayments.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex w-fit items-center rounded-md px-2.5 py-1 text-xs font-semibold ${
            twoFactorEnabled
              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          {twoFactorEnabled ? "2FA Enabled" : "2FA Disabled"}
        </span>
      </div>

      {!hasTransactionPin ? (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
          Set a Transaction Security PIN above first before enabling 2FA.
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="two-factor-pin"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#1B2330] dark:text-slate-200"
            >
              <Lock className="w-3.5 h-3.5 text-[#3C9E82]" />
              Confirm with Transaction PIN
            </label>
            <input
              id="two-factor-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 4–6 digit PIN"
              className="w-full sm:max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#3C9E82]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`rounded-xl px-5 py-2.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
              twoFactorEnabled
                ? "border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100"
                : "bg-[#88D8BE] text-[#1B2330] hover:bg-[#73CCB0]"
            }`}
          >
            {isLoading
              ? "Updating..."
              : twoFactorEnabled
              ? "Disable 2FA"
              : "Enable 2FA"}
          </button>
        </div>
      )}
    </form>
  );
}