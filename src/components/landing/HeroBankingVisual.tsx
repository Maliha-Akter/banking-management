"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, ShieldCheck } from "lucide-react";

function FinovaLogoMark() {
  return (
    <svg
      width="32"
      height="26"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M1 2.5C1 1.67 1.67 1 2.5 1H22.5L26 5.5H4.5L1 2.5Z" fill="#5EBFA2" />
      <path d="M4.5 7.5H25.5L29 12H8L4.5 7.5Z" fill="#7AD1B8" />
      <path d="M8 14H28L31 18.5H11L8 14Z" fill="#B5E5D6" />
      <path
        d="M11 20.5H27.5L30.5 25H14.5C13.2 25 11.9 24.3 11.3 23.1L11 20.5Z"
        fill="#F2BE42"
      />
    </svg>
  );
}

export default function HeroBankingVisual() {
  return (
    <div className="relative w-full max-w-lg mx-auto lg:max-w-none py-6 px-2 sm:px-6 overflow-hidden rounded-3xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 h-56 w-56 rounded-full bg-[#1D8A78]/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -left-10 h-52 w-52 rounded-full bg-[#F2B84B]/15 blur-2xl"
      />

      <div className="relative space-y-4">
        <div className="animate-finova-float relative rounded-2xl bg-[#102A43] text-white p-6 shadow-[0_20px_50px_-14px_rgba(16,42,67,0.35)] border border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <FinovaLogoMark />
              <span className="text-sm font-semibold tracking-tight text-white">
                Finova Wallet
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#88D8BE]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Savings Account
            </span>
          </div>

          <div className="mt-7">
            <p className="text-xs font-medium text-slate-300">Available balance (demo)</p>
            <p className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-white tabular-nums">
              &#2547;85,450.00
            </p>
          </div>

          <div className="mt-7 flex items-center justify-between pt-4 border-t border-white/10 text-xs text-slate-300">
            <span className="font-mono tracking-wider tabular-nums">**** **** **** 2026</span>
            <span className="font-medium text-[#F2B84B]">Active</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
          <div className="animate-finova-float-reverse rounded-2xl bg-white p-4 border border-[#102A43]/10 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-xs font-medium text-[#344054]">Monthly activity</p>
                <p className="text-base font-bold text-[#102A43] tabular-nums mt-0.5">
                  &#2547;34,200
                </p>
              </div>
              <span className="text-[11px] font-semibold text-[#1D8A78]">6-mo trend</span>
            </div>

            <svg
              viewBox="0 0 220 72"
              className="w-full h-16 overflow-visible"
              role="img"
              aria-label="Illustrative monthly banking trend line"
            >
              <defs>
                <linearGradient id="finovaChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D8A78" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#1D8A78" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M 4 58 C 36 52, 54 34, 86 38 C 118 42, 138 18, 168 22 C 190 25, 204 12, 216 10 L 216 70 L 4 70 Z"
                fill="url(#finovaChartFill)"
              />
              <path
                d="M 4 58 C 36 52, 54 34, 86 38 C 118 42, 138 18, 168 22 C 190 25, 204 12, 216 10"
                fill="none"
                stroke="#1D8A78"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="animate-finova-draw"
              />
              <circle cx="216" cy="10" r="4" fill="#F2B84B" stroke="#102A43" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="rounded-2xl bg-white p-4 border border-[#102A43]/10 shadow-sm flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#102A43]">Recent activity</p>
              <span className="text-[11px] font-medium text-[#344054]">Sample view</span>
            </div>

            <div className="space-y-2.5">
              <div className="animate-finova-toast flex items-center justify-between gap-2 rounded-xl bg-[#EAF5F1] px-3 py-2 border border-[#1D8A78]/15">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1D8A78] text-white shrink-0">
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#102A43] truncate">Money received</p>
                    <p className="text-[11px] text-[#344054] truncate">Internal account</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#1D8A78] tabular-nums shrink-0">
                  +&#2547;5,000
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F7FA] px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#102A43]/10 text-[#102A43] shrink-0">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#102A43] truncate">Fund transfer</p>
                    <p className="text-[11px] text-[#344054] truncate">Personal transfer</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#102A43] tabular-nums shrink-0">
                  -&#2547;2,000
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}