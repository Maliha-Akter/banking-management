"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Landmark,
  Shield,
  X,
  RefreshCw,
  Info,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminAccountsQuery,
  useGetAdminUsersQuery,
  useGetAdminAccountRequestsQuery,
  useCreateBankAccountMutation,
  useReviewAccountRequestMutation,
  type BankAccountRecord,
  type AccountRequestRecord,
  type AdminUserRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function StaffAccountsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create Account Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    userId: "",
    accountType: "Savings" as "Savings" | "Current" | "Business",
  });

  // View Account Modal
  const [selectedAccount, setSelectedAccount] =
    useState<BankAccountRecord | null>(null);

  // Confirm Dialog for Account Application Review
  const [pendingDecision, setPendingDecision] = useState<{
    req: AccountRequestRecord;
    customerName: string;
    decision: "Approved" | "Rejected";
  } | null>(null);

  const {
    data: accounts = [],
    isLoading: isLoadingAccounts,
    isFetching: isFetchingAccounts,
    refetch: refetchAccounts,
  } = useGetAdminAccountsQuery({
    accountType: typeFilter !== "all" ? typeFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });

  const {
    data: customers = [],
    isFetching: isFetchingUsers,
    refetch: refetchUsers,
  } = useGetAdminUsersQuery();

  const {
    data: accountRequests = [],
    isFetching: isFetchingRequests,
    refetch: refetchRequests,
  } = useGetAdminAccountRequestsQuery();

  const [createBankAccount, { isLoading: isCreating }] =
    useCreateBankAccountMutation();
  const [reviewAccountRequest, { isLoading: isReviewing }] =
    useReviewAccountRequestMutation();

  const isRefreshing =
    isFetchingAccounts || isFetchingUsers || isFetchingRequests;

  const handleRefreshAll = () => {
    refetchAccounts();
    refetchUsers();
    refetchRequests();
  };

  const customerMap = useMemo(() => {
    const map = new Map<string, AdminUserRecord>();
    customers.forEach((c) => map.set(c._id, c));
    return map;
  }, [customers]);

  const verifiedCustomers = useMemo(
    () =>
      customers.filter(
        (c) => c.kycVerified || c.verificationStatus === "verified"
      ),
    [customers]
  );

  const pendingRequests = useMemo(
    () => accountRequests.filter((r) => r.status === "Pending"),
    [accountRequests]
  );

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((account) => {
      const owner = customerMap.get(account.userId);
      return (
        account.accountNumber.toLowerCase().includes(q) ||
        (owner?.name || "").toLowerCase().includes(q) ||
        (owner?.email || "").toLowerCase().includes(q)
      );
    });
  }, [accounts, customerMap, search]);

  const handleConfirmReviewApplication = async () => {
    if (!pendingDecision) return;
    const { req, decision } = pendingDecision;
    try {
      const res = await reviewAccountRequest({
        requestId: req._id,
        decision,
        reviewNote:
          decision === "Rejected"
            ? "Account application declined by Bank Staff."
            : "KYC verified and bank account opened with $0.00 initial balance.",
      }).unwrap();

      toast.success(res.message || `Application ${decision.toLowerCase()}.`);
      setPendingDecision(null);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Could not process application."
      );
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.userId) {
      toast.error("Please select a verified customer.");
      return;
    }

    try {
      const res = await createBankAccount({
        userId: createForm.userId,
        accountType: createForm.accountType,
      }).unwrap();

      toast.success(
        res.message || "Bank account opened with $0.00 initial balance."
      );
      setShowCreateModal(false);
      setCreateForm({ userId: "", accountType: "Savings" });
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Account creation failed."
      );
    }
  };

  const selectedOwner = selectedAccount
    ? customerMap.get(selectedAccount.userId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Customer Bank Accounts
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review customer bank account applications, verify KYC eligibility,
            and open new accounts at $0 initial balance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Open Bank Account
        </button>
      </div>

      {/* Pending Customer Account Applications */}
      <div className="space-y-4 rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
              <Clock className="h-4 w-4 text-[#D49B1A] dark:text-amber-400" />
              Pending Bank Account Applications ({pendingRequests.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Approving an application automatically creates a $0.00 Active bank
              account with a unique 12-digit number.
            </p>
          </div>
        </div>

        {pendingRequests.length === 0 ? (
          <p className="rounded-xl bg-[#EFF6F3]/50 dark:bg-slate-800/60 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No pending customer account applications.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {pendingRequests.map((req) => {
              const customer = customerMap.get(req.userId);
              const customerName = customer?.name || "Customer";
              const isKycOk = Boolean(
                customer?.kycVerified ||
                  customer?.verificationStatus === "verified"
              );
              const isBusy =
                isReviewing && pendingDecision?.req._id === req._id;

              return (
                <div
                  key={req._id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#3C9E82] dark:text-emerald-400">
                        {req.requestCode}
                      </span>
                      <span className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                        {customerName} — {req.accountType} Account
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isKycOk
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#3C9E82] dark:text-emerald-300"
                            : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {isKycOk ? "KYC Verified" : "KYC Incomplete"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {customer?.email || req.userId} · Purpose: {req.purpose}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isReviewing}
                      onClick={() =>
                        setPendingDecision({
                          req,
                          customerName,
                          decision: "Rejected",
                        })
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={isReviewing || !isKycOk}
                      onClick={() =>
                        setPendingDecision({
                          req,
                          customerName,
                          decision: "Approved",
                        })
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-[#88D8BE] px-4 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isBusy ? "Creating..." : "Approve & Open ($0)"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Search by account number, customer name, or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by account number, customer name, or email..."
              className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800/70 pl-10 pr-4 text-sm text-[#1B2330] dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-800"
            />
          </div>

          <select
            aria-label="Filter by account type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          >
            <option value="all">All Types</option>
            <option value="Savings">Savings</option>
            <option value="Current">Current</option>
            <option value="Business">Business</option>
          </select>

          <select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Frozen">Frozen</option>
            <option value="Closed">Closed</option>
          </select>

          <button
            type="button"
            aria-label="Refresh accounts"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900">
        {isLoadingAccounts ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No bank accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-slate-800 bg-[#EFF6F3]/60 dark:bg-slate-800/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Account Number</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Balance</th>
                  <th className="px-5 py-3.5">Daily Limit</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAccounts.map((account) => {
                  const owner = customerMap.get(account.userId);
                  return (
                    <tr
                      key={account._id}
                      className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4 font-mono font-bold text-[#1B2330] dark:text-slate-100">
                        {account.accountNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                          {owner?.name || "Customer"}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          {owner?.email || account.userId}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-medium text-[#3C9E82] dark:text-emerald-400">
                        {account.accountType}
                      </td>
                      <td className="px-5 py-4 font-extrabold text-[#1B2330] dark:text-slate-100">
                        {formatCurrency(account.balance)}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                        {formatCurrency(account.dailyTransferLimit)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            account.status === "Active"
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-[#3C9E82] dark:text-emerald-300"
                              : account.status === "Frozen"
                              ? "bg-amber-50 dark:bg-amber-950/50 text-[#D49B1A] dark:text-amber-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {account.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAccount(account)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Bank Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <Landmark className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Open Customer Bank Account
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close create account modal"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Select KYC-Verified Customer *
                </label>
                <select
                  required
                  aria-label="Select verified customer"
                  value={createForm.userId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, userId: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-800"
                >
                  <option value="">Choose a verified customer...</option>
                  {verifiedCustomers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name || "Unnamed"} ({c.email})
                    </option>
                  ))}
                </select>
                {verifiedCustomers.length === 0 && (
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                    No KYC-verified customers found yet. Verify a customer in
                    Customer Management first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Account Type *
                </label>
                <select
                  aria-label="Select account type"
                  value={createForm.accountType}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      accountType: e.target.value as
                        | "Savings"
                        | "Current"
                        | "Business",
                    })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-800"
                >
                  <option value="Savings">Savings Account</option>
                  <option value="Current">Current Account</option>
                  <option value="Business">Business Account</option>
                </select>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-[#EFF6F3] dark:bg-slate-800/80 p-3 text-xs text-[#1B2330] dark:text-slate-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3C9E82] dark:text-emerald-400" />
                <span>
                  New accounts start with an initial balance of{" "}
                  <strong>$0.00</strong>. Funds are added later via verified
                  deposit requests.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || verifiedCustomers.length === 0}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isCreating ? "Creating..." : "Create Account ($0)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Account Modal */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-[#3C9E82] dark:text-emerald-400" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Account Details
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close account details modal"
                onClick={() => setSelectedAccount(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-sm">
              <div className="rounded-2xl bg-[#EFF6F3]/70 dark:bg-slate-800/80 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Account Owner
                </p>
                <p className="font-bold text-[#1B2330] dark:text-slate-100">
                  {selectedOwner?.name || "Customer"}{" "}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    ({selectedOwner?.email || selectedAccount.userId})
                  </span>
                </p>
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Account Number
                </p>
                <p className="mt-0.5 font-mono text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  {selectedAccount.accountNumber}
                </p>
                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Current Balance
                </p>
                <p className="text-2xl font-black text-[#3C9E82] dark:text-emerald-400">
                  {formatCurrency(selectedAccount.balance)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">Account Type</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {selectedAccount.accountType}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">Status</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {selectedAccount.status}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">Daily Limit</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(selectedAccount.dailyTransferLimit)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">
                    Max Single Transfer
                  </p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(selectedAccount.maxSingleTransaction)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">
                    Minimum Balance
                  </p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {formatCurrency(selectedAccount.minBalance)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-slate-400 dark:text-slate-500">Opened On</p>
                  <p className="mt-1 font-bold text-[#1B2330] dark:text-slate-100">
                    {new Date(selectedAccount.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Freezing accounts or modifying transaction limits requires
                  Administrator privileges.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Account Application Review */}
      <ConfirmDialog
        open={Boolean(pendingDecision)}
        title={
          pendingDecision?.decision === "Approved"
            ? "Approve & Open Bank Account"
            : "Reject Account Application"
        }
        description={
          pendingDecision?.decision === "Approved"
            ? `Approve application ${pendingDecision.req.requestCode} for ${pendingDecision.customerName} and open a new ${pendingDecision.req.accountType} account with $0.00 initial balance?`
            : `Reject ${pendingDecision?.req.accountType} account application ${pendingDecision?.req.requestCode} from ${pendingDecision?.customerName}?`
        }
        confirmLabel={
          pendingDecision?.decision === "Approved"
            ? "Approve & Open ($0)"
            : "Reject Application"
        }
        tone={
          pendingDecision?.decision === "Rejected" ? "danger" : "primary"
        }
        loading={isReviewing}
        onConfirm={handleConfirmReviewApplication}
        onCancel={() => setPendingDecision(null)}
      />
    </div>
  );
}