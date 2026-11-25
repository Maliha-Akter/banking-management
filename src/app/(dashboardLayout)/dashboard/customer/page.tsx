"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Send,
  PlusCircle,
  BarChart3,
  AlertTriangle,
  Clock,
  ArrowRight,
  CreditCard,
  TrendingDown,
  PieChart as PieChartIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { authClient } from "@/app/lib/auth-client";
import { type User } from "@/app/lib/auth";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  useGetCustomerDashboardQuery,
  useGetTransactionsQuery,
} from "@/store/api/finovaApi";
import { setSelectedAccountId } from "@/store/features/accounts/accountsSlice";
import { useTheme } from "@/components/ThemeProvider";

type FinovaUser = User & { role?: string };

const CHART_COLORS = ["#3C9E82", "#1B2330", "#F2BE42", "#5EBFA2", "#64748B"];
const DARK_CHART_COLORS = ["#5EBFA2", "#94A3B8", "#F2BE42", "#3C9E82", "#64748B"];

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    val || 0
  );

export default function CustomerDashboardPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user as FinovaUser | undefined;

  const selectedAccountId = useAppSelector(
    (state) => state.accounts.selectedAccountId
  );

  const shouldFetch = Boolean(
    !sessionLoading &&
      currentUser?.email &&
      (!currentUser.role || currentUser.role === "customer")
  );

  const {
    data: dashboardRes,
    isLoading,
    error: dashboardError,
  } = useGetCustomerDashboardQuery(undefined, { skip: !shouldFetch });

  const { data: accountTxRes } = useGetTransactionsQuery(
    { accountId: selectedAccountId, limit: 5 },
    { skip: !shouldFetch || selectedAccountId === "all" }
  );

  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      router.replace("/auth/login");
      return;
    }
    if (!sessionLoading && currentUser?.role && currentUser.role !== "customer") {
      router.replace(`/dashboard/${currentUser.role}`);
    }
  }, [currentUser, sessionLoading, router]);

  if (sessionLoading || isLoading) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading your Finova banking overview...
      </div>
    );
  }

  const data = dashboardRes?.data;
  if (dashboardError || !data) {
    return (
      <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-6 text-sm text-red-700 dark:text-red-300">
        Unable to load dashboard data. Please refresh or sign in again.
      </div>
    );
  }

  const { profile, cards, accounts, charts, recentTransactions } = data;
  const kycStatus = profile?.verificationStatus || "incomplete";

  const activeAccount =
    selectedAccountId === "all"
      ? null
      : accounts.find((acc) => acc._id === selectedAccountId) || null;

  const displayedBalance = activeAccount
    ? activeAccount.balance
    : cards.totalBalance;

  const displayedTransactions =
    selectedAccountId === "all"
      ? recentTransactions
      : accountTxRes?.data ?? recentTransactions;

  const gridStroke = isDark ? "#1E293B" : "#E2E8F0";
  const tickColor = isDark ? "#94A3B8" : "#64748B";
  const spendingStroke = isDark ? "#88D8BE" : "#1B2330";
  const piePalette = isDark ? DARK_CHART_COLORS : CHART_COLORS;
  const tooltipStyle = {
    borderRadius: "12px",
    border: isDark ? "1px solid #334155" : "1px solid #E2E8F0",
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    color: isDark ? "#F1F5F9" : "#1B2330",
    fontSize: "12px",
  };

  return (
    <div className="space-y-6">
      {kycStatus === "incomplete" && (
        <div className="rounded-2xl border border-[#F2BE42]/50 bg-[#FFFDF5] dark:bg-amber-950/25 dark:border-amber-700/50 p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-[#F2BE42]/20 p-2.5 text-[#D49B1A] dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    Complete your profile
                  </h2>
                  <span className="rounded-md bg-[#F2BE42]/25 px-2 py-0.5 text-[11px] font-semibold text-[#9C6F08] dark:text-amber-300">
                    Incomplete
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Please provide your personal information to apply for a bank account.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/customer/profile"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#88D8BE] px-4 py-2.5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0]"
            >
              Complete Profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {kycStatus === "pending" && (
        <div className="rounded-2xl border border-[#88D8BE]/60 dark:border-emerald-800/60 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-[#EFF6F3] dark:bg-emerald-950/50 p-2.5 text-[#3C9E82] dark:text-emerald-400">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    Verification Pending
                  </h2>
                  <span className="rounded-md bg-[#88D8BE]/25 px-2 py-0.5 text-[11px] font-semibold text-[#2E7D65] dark:text-emerald-300">
                    Under Staff Review
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Your KYC profile is waiting for Staff approval. Bank account
                  applications unlock once verified.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/customer/profile"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3C9E82] dark:text-emerald-400 hover:underline"
            >
              View Profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {kycStatus === "correction_required" && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-rose-100 dark:bg-rose-900/50 p-2.5 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-rose-950 dark:text-rose-200">
                  Profile Correction Required
                </h2>
                <p className="mt-1 text-xs text-rose-800 dark:text-rose-300">
                  {profile?.verificationNote ||
                    "Staff requested updates to your KYC details. Please review and resubmit."}
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/customer/profile"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              Update &amp; Resubmit <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Header + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#1B2330]/[0.08] dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
              Welcome back, {currentUser?.name?.split(" ")[0] || "Customer"}
            </h1>
            {kycStatus === "verified" && (
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-bold text-[#3C9E82] dark:text-emerald-300">
                Active
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor your balances, transfers, deposits, and active loans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/customer/transfer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#88D8BE] hover:bg-[#73CCB0] text-xs font-bold text-[#1B2330] transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            Transfer
          </Link>
          <Link
            href="/dashboard/customer/deposits"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-[#1B2330]/[0.1] dark:border-slate-700 hover:bg-[#EFF6F3] dark:hover:bg-slate-800 text-xs font-semibold text-[#1B2330] dark:text-slate-100 transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#3C9E82] dark:text-emerald-400" />
            Deposit
          </Link>
          <Link
            href="/dashboard/customer/accounts"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-[#1B2330]/[0.1] dark:border-slate-700 hover:bg-[#EFF6F3] dark:hover:bg-slate-800 text-xs font-semibold text-[#1B2330] dark:text-slate-100 transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5 text-[#3C9E82] dark:text-emerald-400" />
            My Accounts
          </Link>
          <Link
            href="/dashboard/customer/loans"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-[#1B2330]/[0.1] dark:border-slate-700 hover:bg-[#EFF6F3] dark:hover:bg-slate-800 text-xs font-semibold text-[#1B2330] dark:text-slate-100 transition-colors"
          >
            <Landmark className="w-3.5 h-3.5 text-[#D49B1A] dark:text-amber-400" />
            Apply for Loan
          </Link>
        </div>
      </div>

      {/* Multi-Account Switcher */}
      {accounts.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => dispatch(setSelectedAccountId("all"))}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              selectedAccountId === "all"
                ? "bg-[#1B2330] text-white border-[#1B2330] dark:bg-[#88D8BE] dark:text-[#1B2330] dark:border-[#88D8BE]"
                : "bg-white dark:bg-slate-900 text-[#1B2330] dark:text-slate-200 border-[#1B2330]/[0.08] dark:border-slate-800 hover:border-[#5EBFA2]"
            }`}
          >
            All Accounts ({accounts.length})
          </button>

          {accounts.map((acc) => (
            <button
              key={acc._id}
              type="button"
              onClick={() => dispatch(setSelectedAccountId(acc._id))}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                selectedAccountId === acc._id
                  ? "bg-[#1B2330] text-white border-[#1B2330] dark:bg-[#88D8BE] dark:text-[#1B2330] dark:border-[#88D8BE]"
                  : "bg-white dark:bg-slate-900 text-[#1B2330] dark:text-slate-200 border-[#1B2330]/[0.08] dark:border-slate-800 hover:border-[#5EBFA2]"
              }`}
            >
              {acc.accountType} ·••{acc.accountNumber.slice(-4)}
            </button>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>
              {activeAccount
                ? `${activeAccount.accountType} Balance`
                : "Total Account Balance"}
            </span>
            <Wallet className="w-4 h-4 text-[#3C9E82] dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums mt-2">
            {formatCurrency(displayedBalance)}
          </p>
          {activeAccount && (
            <p className="text-[11px] font-medium text-[#3C9E82] dark:text-emerald-400 mt-1">
              Status: {activeAccount.status} · #{activeAccount.accountNumber}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Deposits</span>
            <ArrowDownLeft className="w-4 h-4 text-[#3C9E82] dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-[#3C9E82] dark:text-emerald-400 tabular-nums mt-2">
            {formatCurrency(cards.totalDeposits)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Withdrawals</span>
            <ArrowUpRight className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums mt-2">
            {formatCurrency(cards.totalWithdrawals)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Active Loans</span>
            <Landmark className="w-4 h-4 text-[#D49B1A] dark:text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-[#1B2330] dark:text-slate-100 tabular-nums mt-2">
            {cards.activeLoansCount}
          </p>
        </div>
      </div>

      {/* Recharts Visualizations: Monthly Spending & Monthly Deposit History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100 flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-[#1B2330] dark:text-[#88D8BE]" />
              Monthly Spending
            </h2>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Last 6 active months
            </span>
          </div>
          {charts.monthlyCashflow.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-16 text-center">
              No completed spending activity yet.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.monthlyCashflow}>
                  <defs>
                    <linearGradient id="spendingFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={spendingStroke} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={spendingStroke} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis tick={{ fontSize: 11, fill: tickColor }} />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value ?? 0)),
                      "Spending",
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="spending"
                    name="Monthly Spending"
                    stroke={spendingStroke}
                    strokeWidth={2.5}
                    fill="url(#spendingFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#3C9E82] dark:text-emerald-400" />
              Monthly Deposit History
            </h2>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Inflows &amp; disbursements
            </span>
          </div>
          {charts.monthlyCashflow.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-16 text-center">
              No completed deposit history yet.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyCashflow}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis tick={{ fontSize: 11, fill: tickColor }} />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value ?? 0)),
                      "Deposits",
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Bar
                    dataKey="deposits"
                    name="Monthly Deposits"
                    fill="#3C9E82"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recharts Visualization: Transaction Distribution */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-[#3C9E82] dark:text-emerald-400" />
            Transaction Distribution
          </h2>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            By volume &amp; category
          </span>
        </div>

        {charts.transactionDistribution.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
            No completed transactions yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
            <div className="lg:col-span-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.transactionDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {charts.transactionDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={piePalette[idx % piePalette.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value ?? 0)),
                      "Volume",
                    ]}
                    contentStyle={tooltipStyle}
                  />
                  <Legend
                    wrapperStyle={{
                      fontSize: "12px",
                      color: isDark ? "#CBD5E1" : "#334155",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-2 space-y-2.5">
              {charts.transactionDistribution.map((item, idx) => (
                <div
                  key={item.name}
                  className="rounded-xl bg-[#EFF6F3]/60 dark:bg-slate-800/70 px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: piePalette[idx % piePalette.length],
                      }}
                    />
                    <div>
                      <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.count} entries
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-bold text-[#3C9E82] dark:text-emerald-400 tabular-nums">
                    {formatCurrency(item.value)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
            {activeAccount
              ? `Recent Transactions — ${activeAccount.accountType} (#${activeAccount.accountNumber})`
              : "Recent Transactions"}
          </h2>
          <Link
            href="/dashboard/customer/transactions"
            className="text-xs font-semibold text-[#3C9E82] dark:text-emerald-400 hover:underline"
          >
            View All History
          </Link>
        </div>

        {displayedTransactions.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
            No transactions yet for this selection.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="py-2.5 pr-4">Transaction ID</th>
                  <th className="py-2.5 pr-4">Type</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {displayedTransactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3 pr-4 font-mono text-[#1B2330] dark:text-slate-100 font-medium">
                      {tx.transactionId}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {tx.type}
                    </td>
                    <td className="py-3 pr-4 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                      {tx.description || "—"}
                    </td>
                    <td className="py-3 pr-4 font-bold text-[#1B2330] dark:text-slate-100 tabular-nums">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 text-right font-semibold text-[#3C9E82] dark:text-emerald-400">
                      {tx.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}