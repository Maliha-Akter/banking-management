"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { useSendTwoFactorCodeMutation } from "@/store/api/finovaApi";

interface TwoFactorOtpBoxProps {
  enabled?: boolean;
  purpose: string;
  value: string;
  onChange: (code: string) => void;
}

export default function TwoFactorOtpBox({
  enabled,
  purpose,
  value,
  onChange,
}: TwoFactorOtpBoxProps) {
  const [sendCode, { isLoading: sending }] = useSendTwoFactorCodeMutation();
  const [issuedCode, setIssuedCode] = useState<string | null>(null);

  if (!enabled) return null;

  const handleRequestOtp = async () => {
    try {
      const res = await sendCode({ purpose }).unwrap();
      if (res.demoOtp) {
        setIssuedCode(res.demoOtp);
      }
      toast.success("6-digit 2FA code sent to your Notifications.");
    } catch (err) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to generate 2FA verification code.";
      toast.error(msg);
    }
  };

  return (
    <div className="rounded-xl border border-[#5EBFA2]/60 bg-[#EFF6F3]/60 dark:bg-slate-800/70 dark:border-slate-700 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B2330] dark:text-slate-100">
          <ShieldCheck className="w-4 h-4 text-[#3C9E82]" />
          Two-Factor Authentication Required
        </span>
        <button
          type="button"
          disabled={sending}
          onClick={handleRequestOtp}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B2330] dark:bg-[#88D8BE] px-3 py-1.5 text-[11px] font-bold text-white dark:text-[#1B2330] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <KeyRound className="w-3 h-3" />
          {sending ? "Sending..." : issuedCode ? "Resend Code" : "Send 2FA Code"}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          required
          aria-label="6-digit 2FA code"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
          placeholder="Enter 6-digit 2FA code"
          className="w-full sm:w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tracking-widest text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#3C9E82]"
        />
        {issuedCode && (
          <p className="text-[11px] text-slate-600 dark:text-slate-300">
            Active Notification OTP:{" "}
            <button
              type="button"
              onClick={() => onChange(issuedCode)}
              className="font-mono font-bold text-[#3C9E82] underline cursor-pointer"
            >
              {issuedCode}
            </button>{" "}
            (click to fill)
          </p>
        )}
      </div>
    </div>
  );
}