"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Wallet,
  ArrowLeftRight,
  Landmark,
  ShieldAlert,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Activity,
  PieChart as PieChartIcon,
  TrendingUp,
  RefreshCw,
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { authClient } from "@/app/lib/auth-client";
import { type User } from "@/app/lib/auth";
import { useTheme } from "@/components/ThemeProvider";
import { useGetAdminDashboardQuery } from "@/store/api/adminApi";

type FinovaUser = User & { role?: string };

const ACCOUNT_PIE_COLORS = ["#5EBFA2", "#1B2330", "#F2BE42", "#88D8BE"];
const ACCOUNT_PIE_COLORS_DARK = ["#5EBFA2", "#60A5FA", "#F2BE42", "#88D8BE"];

const getLoanStatusColor = (status: string) => {
  if (status === "Active" || status === "Completed" || status === "Approved") {
    return "#5EBFA2";
  }
  if (status === "Rejected") return "#E11D48";
  if (status === "Under Review") return "#0284C7";
  return "#F2BE42";
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

const formatCompact = (value: number) =>
  new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value || 0);

export default function AdminDashboardPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user as FinovaUser | undefined;
  const isAdmin = Boolean(!sessionLoading && currentUser?.role === "admin");

  useEffect(() => {
    if (!sessionLoading && (!currentUser || currentUser.role !== "admin")) {
      router.replace("/unauthorized");
    }
  }, [currentUser, sessionLoading, router]);

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAdminDashboardQuery(undefined, { skip: !isAdmin });

  const gridStroke = isDark ? "#1E293B" : "#E2E8F0";
  const axisTickColor = isDark ? "#94A3B8" : "#64748B";
  const categoryTickColor = isDark ? "#E2E8F0" : "#1B2330";
  const pieColors = isDark ? ACCOUNT_PIE_COLORS_DARK : ACCOUNT_PIE_COLORS;
  const withdrawalBarFill = isDark ? "#94A3B8" : "#1B2330";
  const lineStrokeColor = isDark ? "#88D8BE" : "#1B2330";
  const dotStrokeColor = isDark ? "#0F172A" : "#1B2330";
  const tooltipStyle = {
    borderRadius: "12px",
    border: isDark
      ? "1px solid rgba(148,163,184,0.2)"
      : "1px solid rgba(27,35,48,0.08)",
    backgroundColor: isDark ? "#0F172A" : "#FFFFFF",
    color: isDark ? "#F1F5F9" : "#1B2330",
    fontSize: "12px",
  };
  const tooltipItemStyle = {
    color: isDark ? "#E2E8F0" : "#1B2330",
  };

  if (sessionLoading || (isAdmin && isLoading)) {
    return (
      <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Syncing Finova administrative analytics...
      </div>
    );
  }

  if (error || !data) {
    const errMsg =
      error && "data" in error
        ? (error.data as { message?: string })?.message
        : undefined;
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
        {errMsg || "Unable to load admin metrics."}
      </div>
    );
  }

  const { cards, charts } = data;
  const totalAccCount = charts.accountDistribution.reduce(
    (s, i) => s + i.count,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#1B2330]/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] sm:text-3xl dark:text-slate-100">
            Admin Bank-Wide Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time liquidity, customer accounts, transactions, and loan analytics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-fit rounded-xl border border-[#1B2330]/[0.08] bg-white px-3 py-1.5 text-xs font-medium text-[#3C9E82] dark:border-slate-800 dark:bg-slate-900 dark:text-emerald-400">
            {currentUser?.email}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh admin analytics"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#1B2330]/[0.08] bg-white px-3 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Bank Balance</span>
            <Wallet className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1B2330] dark:text-slate-100">
            {formatCurrency(cards.totalBankBalance)}
          </p>
        </div>

        <Link
          href="/dashboard/admin/customers"
          className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 transition hover:border-[#5EBFA2] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Customers</span>
            <Users className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1B2330] dark:text-slate-100">
            {cards.totalCustomers.toLocaleString()}
          </p>
        </Link>

        <Link
          href="/dashboard/admin/accounts"
          className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 transition hover:border-[#5EBFA2] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Bank Accounts</span>
            <ArrowLeftRight className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1B2330] dark:text-slate-100">
            {cards.totalAccounts.toLocaleString()}
          </p>
        </Link>

        <Link
          href="/dashboard/admin/transactions"
          className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 transition hover:border-[#5EBFA2] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#5EBFA2]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Transactions</span>
            <Activity className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#1B2330] dark:text-slate-100">
            {cards.totalTransactions.toLocaleString()}
          </p>
        </Link>
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="rounded-xl bg-[#EFF6F3] p-2.5 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300">
            <ArrowDownLeft className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Deposits
            </p>
            <p className="text-lg font-bold tabular-nums text-[#1B2330] dark:text-slate-100">
              {formatCurrency(cards.totalDeposits)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <span className="rounded-xl bg-[#EFF6F3] p-2.5 text-[#1B2330] dark:bg-slate-800 dark:text-slate-200">
            <ArrowUpRight className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Withdrawals
            </p>
            <p className="text-lg font-bold tabular-nums text-[#1B2330] dark:text-slate-100">
              {formatCurrency(cards.totalWithdrawals)}
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/admin/loans"
          className="flex items-center gap-3.5 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 transition hover:border-[#D49B1A] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-400"
        >
          <span className="rounded-xl bg-amber-50 p-2.5 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300">
            <Landmark className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Loan Applications
            </p>
            <p className="text-lg font-bold tabular-nums text-[#1B2330] dark:text-slate-100">
              {cards.pendingLoans}
            </p>
          </div>
        </Link>

        <Link
          href="/dashboard/admin/transactions"
          className="flex items-center gap-3.5 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 transition hover:border-red-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-500/50"
        >
          <span className="rounded-xl bg-red-50 p-2.5 text-red-600 dark:bg-rose-500/15 dark:text-rose-300">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Flagged Transactions
            </p>
            <p className="text-lg font-bold tabular-nums text-red-600 dark:text-rose-400">
              {cards.flaggedTransactions}
            </p>
          </div>
        </Link>
      </div>

      {/* Analytics Row 1 (Recharts): Monthly Transaction Volume + Deposit vs Withdrawal */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: Monthly Transaction Volume */}
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
            <BarChart3 className="h-4 w-4 text-[#3C9E82]" />
            Monthly Transaction Volume
          </h2>
          {charts.monthlyActivity.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No completed transactions recorded yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={charts.monthlyActivity}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="finovaVolumeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5EBFA2" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#88D8BE" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${formatCompact(Number(v))}`}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(Number(value ?? 0)),
                      "Total Volume",
                    ]}
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Area
                    type="monotone"
                    dataKey="volume"
                    name="Volume"
                    stroke="#3C9E82"
                    strokeWidth={2.5}
                    fill="url(#finovaVolumeGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 2: Deposit vs Withdrawal */}
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
            <TrendingUp className="h-4 w-4 text-[#3C9E82]" />
            Deposit vs Withdrawal
          </h2>
          {charts.monthlyActivity.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No deposit or withdrawal activity yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.monthlyActivity}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${formatCompact(Number(v))}`}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      formatCurrency(Number(value ?? 0)),
                      String(name),
                    ]}
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", color: axisTickColor }} />
                  <Bar
                    dataKey="deposits"
                    name="Deposits"
                    fill="#5EBFA2"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="withdrawals"
                    name="Withdrawals"
                    fill={withdrawalBarFill}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Analytics Row 2 (Recharts): Account Distribution, Loan Approval Statistics, Monthly Banking Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Chart 3: Account Distribution */}
        <div className="space-y-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
            <PieChartIcon className="h-4 w-4 text-[#3C9E82]" />
            Account Distribution
          </h2>
          {charts.accountDistribution.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No bank accounts created yet.
            </p>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.accountDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {charts.accountDistribution.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={pieColors[index % pieColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [
                        `${Number(value ?? 0)} accounts`,
                        String(name),
                      ]}
                      contentStyle={tooltipStyle}
                      itemStyle={tooltipItemStyle}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", color: axisTickColor }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 pt-1">
                {charts.accountDistribution.map((item, idx) => {
                  const share =
                    totalAccCount > 0
                      ? Math.round((item.count / totalAccCount) * 100)
                      : 0;
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl bg-[#EFF6F3]/60 px-3 py-2 text-xs dark:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: pieColors[idx % pieColors.length],
                          }}
                        />
                        <span className="font-bold text-[#1B2330] dark:text-slate-100">
                          {item.name} ({share}%)
                        </span>
                      </div>
                      <span className="font-bold tabular-nums text-[#3C9E82] dark:text-emerald-400">
                        {formatCurrency(item.balance)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Chart 4: Loan Approval Statistics */}
        <div className="space-y-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
            <Landmark className="h-4 w-4 text-[#3C9E82]" />
            Loan Approval Statistics
          </h2>
          {charts.loanStatistics.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No loan applications submitted yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.loanStatistics}
                  layout="vertical"
                  margin={{ top: 8, right: 18, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={92}
                    tick={{ fontSize: 11, fill: categoryTickColor, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${Number(value ?? 0)} loans`, "Count"]}
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={24}>
                    {charts.loanStatistics.map((stat) => (
                      <Cell
                        key={stat.status}
                        fill={getLoanStatusColor(stat.status)}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 5: Monthly Banking Activity */}
        <div className="space-y-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
            <Activity className="h-4 w-4 text-[#3C9E82]" />
            Monthly Banking Activity
          </h2>
          {charts.monthlyActivity.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              No monthly activity yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={charts.monthlyActivity}
                  margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: axisTickColor }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value ?? 0)} transactions`,
                      "Activity Count",
                    ]}
                    contentStyle={tooltipStyle}
                    itemStyle={tooltipItemStyle}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Transactions"
                    stroke={lineStrokeColor}
                    strokeWidth={2.5}
                    dot={{
                      r: 4,
                      fill: "#5EBFA2",
                      strokeWidth: 2,
                      stroke: dotStrokeColor,
                    }}
                    activeDot={{ r: 6, fill: "#3C9E82" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}