"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ClipboardCheck,
  Landmark,
  Activity,
  Users,
  Wallet,
  ArrowLeftRight,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Info,
} from "lucide-react";
import {
  useGetStaffDashboardQuery,
  type StaffDashboardData,
} from "@/store/api/adminApi";

const DEFAULT_STATS: StaffDashboardData = {
  pendingVerifications: 0,
  pendingRequests: 0,
  pendingAccountRequests: 0,
  pendingLoans: 0,
  transactionsToday: 0,
  flaggedTransactions: 0,
};

export default function StaffDashboardPage() {
  const {
    data: statsData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetStaffDashboardQuery();

  const stats: StaffDashboardData = {
    ...DEFAULT_STATS,
    ...(statsData || {}),
  };

  const errorMessage = isError
    ? (error as { data?: { message?: string } })?.data?.message ||
      "Failed to load bank operations overview."
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Bank Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Verify customer KYC profiles, open bank accounts, review deposit and
            withdrawal requests, and monitor daily transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex h-10 items-center gap-2 self-start rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
          />
          Refresh Queue
        </button>
      </div>

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/35 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="shrink-0 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 px-3 py-1 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Primary 4 Staff KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/staff/customers"
          className="group rounded-2xl border border-[#F2BE42]/50 dark:border-amber-700/50 bg-[#FFFDF5] dark:bg-amber-950/25 p-5 transition hover:border-[#D49B1A]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9C6F08] dark:text-amber-300">
              Pending Verifications
            </span>
            <ShieldCheck className="h-5 w-5 text-[#D49B1A] dark:text-amber-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#1B2330] dark:text-slate-100">
            {isLoading ? "—" : stats.pendingVerifications}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#9C6F08] dark:text-amber-300 group-hover:underline">
            Review KYC Profiles <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Link>

        <Link
          href="/dashboard/staff/transactions"
          className="group rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Pending Requests
            </span>
            <ClipboardCheck className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#1B2330] dark:text-slate-100">
            {isLoading ? "—" : stats.pendingRequests}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#3C9E82] dark:text-emerald-400 group-hover:underline">
            Deposits &amp; Withdrawals <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Link>

        <Link
          href="/dashboard/staff/loans"
          className="group rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Loan Applications
            </span>
            <Landmark className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#1B2330] dark:text-slate-100">
            {isLoading ? "—" : stats.pendingLoans}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#3C9E82] dark:text-emerald-400 group-hover:underline">
            Verify &amp; Forward <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Link>

        <Link
          href="/dashboard/staff/transactions"
          className="group rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Transactions Today
            </span>
            <Activity className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-black text-[#1B2330] dark:text-slate-100">
            {isLoading ? "—" : stats.transactionsToday}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#3C9E82] dark:text-emerald-400 group-hover:underline">
            Inspect Ledger <ArrowRight className="h-3.5 w-3.5" />
          </p>
        </Link>
      </div>

      {/* Secondary Operations Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/staff/accounts"
          className="flex items-center justify-between rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition hover:border-[#5EBFA2]"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Pending Bank Account Applications
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
              {isLoading ? "—" : stats.pendingAccountRequests}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Open new Savings, Current, or Business accounts for verified
              customers
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EFF6F3] dark:bg-emerald-950/50 text-[#3C9E82] dark:text-emerald-400">
            <Wallet className="h-5 w-5" />
          </div>
        </Link>

        <Link
          href="/dashboard/staff/transactions"
          className="flex items-center justify-between rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition hover:border-rose-300 dark:hover:border-rose-700"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">
              Flagged / Suspicious Transactions
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-rose-700 dark:text-rose-400">
              {isLoading ? "—" : stats.flaggedTransactions}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Escalated in the ledger for Administrator security review
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </Link>
      </div>

      {/* Staff Quick Navigation */}
      <div className="space-y-4 rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
          Staff Workflows
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/dashboard/staff/customers"
            className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 transition hover:bg-[#EFF6F3]/60 dark:hover:bg-slate-800/70"
          >
            <Users className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                Customer Management
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verify KYC &amp; walk-in signup
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard/staff/accounts"
            className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 transition hover:bg-[#EFF6F3]/60 dark:hover:bg-slate-800/70"
          >
            <Wallet className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                Account Management
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Approve &amp; open $0 accounts
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard/staff/transactions"
            className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 transition hover:bg-[#EFF6F3]/60 dark:hover:bg-slate-800/70"
          >
            <ArrowLeftRight className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                Transaction Operations
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Review requests &amp; flag risk
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard/staff/loans"
            className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 p-4 transition hover:bg-[#EFF6F3]/60 dark:hover:bg-slate-800/70"
          >
            <Landmark className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                Loan Verification
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Add notes &amp; forward to Admin
              </p>
            </div>
          </Link>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-[#EFF6F3] dark:bg-slate-800/70 p-3.5 text-xs text-[#1B2330] dark:text-slate-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3C9E82] dark:text-emerald-400" />
          <span>
            Role scope: Bank Staff verify KYC documents, create customer accounts,
            review deposit/withdrawal and loan applications, and flag suspicious
            activity. Final loan disbursements, account freezes, and bank-wide
            limit changes require Administrator approval.
          </span>
        </div>
      </div>
    </div>
  );
}