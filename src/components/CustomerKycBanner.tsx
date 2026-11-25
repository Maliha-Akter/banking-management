"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, Clock, ArrowRight, CheckCircle2 } from "lucide-react";

interface CustomerKycBannerProps {
  status?: "incomplete" | "pending" | "verified" | "correction_required";
  note?: string;
}

export function CustomerKycBanner({
  status = "incomplete",
  note,
}: CustomerKycBannerProps) {
  if (status === "verified") {
    return null;
  }

  if (status === "pending") {
    return (
      <div className="rounded-2xl border border-[#88D8BE]/60 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#EFF6F3] p-2.5 text-[#3C9E82]">
              <Clock size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#1B2330]">
                  Verification Pending
                </h3>
                <span className="rounded-md bg-[#88D8BE]/25 px-2 py-0.5 text-[11px] font-semibold text-[#2E7D65]">
                  Under Review
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Your profile has been submitted. Please wait for Staff review
                before applying for a bank account.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/customer/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3C9E82] hover:text-[#1B2330]"
          >
            View Submission
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const isCorrection = status === "correction_required";

  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        isCorrection
          ? "border-rose-200 bg-rose-50/70"
          : "border-[#F2BE42]/50 bg-[#FFFDF5]"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`rounded-xl p-2.5 ${
              isCorrection
                ? "bg-rose-100 text-rose-600"
                : "bg-[#F2BE42]/20 text-[#D49B1A]"
            }`}
          >
            {isCorrection ? (
              <AlertTriangle size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#1B2330]">
                {isCorrection
                  ? "Profile Correction Required"
                  : "Complete your profile"}
              </h3>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  isCorrection
                    ? "bg-rose-200/70 text-rose-800"
                    : "bg-[#F2BE42]/25 text-[#9C6F08]"
                }`}
              >
                {isCorrection ? "Correction Needed" : "Incomplete"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {isCorrection
                ? note ||
                  "Staff requested updates to your KYC details. Please update and resubmit."
                : "Please provide your personal information to apply for a bank account."}
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/customer/profile"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#88D8BE] px-4 py-2.5 text-xs font-bold text-[#1B2330] transition hover:bg-[#73CCB0]"
        >
          Complete Profile
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}