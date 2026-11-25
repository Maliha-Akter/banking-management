"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Landmark,
  SlidersHorizontal,
  Snowflake,
  PlayCircle,
  X,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminAccountsQuery,
  useGetAdminUsersQuery,
  useCreateBankAccountMutation,
  useUpdateBankAccountMutation,
  type BankAccountRecord,
  type AdminUserRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function AdminAccountsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create Account Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    userId: "",
    accountType: "Savings" as "Savings" | "Current" | "Business",
    initialDeposit: "",
  });

  // Edit Account & Limits Modal
  const [editTarget, setEditTarget] = useState<BankAccountRecord | null>(null);
  const [editForm, setEditForm] = useState({
    accountType: "Savings" as "Savings" | "Current" | "Business",
    status: "Active" as "Active" | "Frozen" | "Closed",
    dailyTransferLimit: "",
    maxSingleTransaction: "",
    minBalance: "",
  });

  // Confirmation dialog state for Freeze / Unfreeze / Close
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
    onProceed: () => Promise<void>;
  } | null>(null);

  const {
    data: accounts = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAdminAccountsQuery({
    accountType: typeFilter,
    status: statusFilter,
  });

  const { data: users = [] } = useGetAdminUsersQuery();
  const [createBankAccount, { isLoading: isCreating }] = useCreateBankAccountMutation();
  const [updateBankAccount, { isLoading: isUpdating }] = useUpdateBankAccountMutation();

  const userMap = useMemo(() => {
    const map = new Map<string, AdminUserRecord>();
    users.forEach((u) => map.set(u._id, u));
    return map;
  }, [users]);

  const verifiedCustomers = useMemo(
    () =>
      users.filter(
        (u) =>
          (!u.role || u.role === "customer" || u.role === "user") &&
          (u.kycVerified || u.verificationStatus === "verified")
      ),
    [users]
  );

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((acc) => {
      const owner = userMap.get(acc.userId);
      return (
        acc.accountNumber.toLowerCase().includes(q) ||
        (owner?.name || "").toLowerCase().includes(q) ||
        (owner?.email || "").toLowerCase().includes(q)
      );
    });
  }, [accounts, userMap, search]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.userId) {
      toast.error("Please select an account owner.");
      return;
    }

    try {
      const depositVal = Number(createForm.initialDeposit);
      await createBankAccount({
        userId: createForm.userId,
        accountType: createForm.accountType,
        ...(createForm.initialDeposit && Number.isFinite(depositVal) && depositVal > 0
          ? { initialDeposit: depositVal }
          : {}),
      }).unwrap();

      toast.success("Bank account created successfully.");
      setShowCreateModal(false);
      setCreateForm({ userId: "", accountType: "Savings", initialDeposit: "" });
    } catch (err) {
      const msg =
        err && typeof err === "object" && "data" in err
          ? (err.data as { message?: string })?.message
          : undefined;
      toast.error(msg || "Account creation failed.");
    }
  };

  const requestFreezeToggle = (acc: BankAccountRecord) => {
    const nextStatus = acc.status === "Frozen" ? "Active" : "Frozen";
    const owner = userMap.get(acc.userId);

    setConfirmAction({
      title: nextStatus === "Frozen" ? "Freeze Bank Account?" : "Unfreeze Bank Account?",
      description:
        nextStatus === "Frozen"
          ? `Freezing ${acc.accountNumber} (${owner?.name || "Customer"}) will immediately restrict all outgoing transfers and withdrawals.`
          : `Unfreezing ${acc.accountNumber} (${owner?.name || "Customer"}) will restore normal banking transactions.`,
      confirmLabel: nextStatus === "Frozen" ? "Freeze Account" : "Unfreeze Account",
      tone: nextStatus === "Frozen" ? "danger" : "primary",
      onProceed: async () => {
        try {
          await updateBankAccount({
            accountId: acc._id,
            status: nextStatus,
          }).unwrap();
          toast.success(
            nextStatus === "Frozen"
              ? `Account ${acc.accountNumber} frozen.`
              : `Account ${acc.accountNumber} unfrozen.`
          );
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Failed to update account status.");
        } finally {
          setConfirmAction(null);
        }
      },
    });
  };

  const openEditModal = (acc: BankAccountRecord) => {
    setEditTarget(acc);
    setEditForm({
      accountType: acc.accountType,
      status: acc.status,
      dailyTransferLimit: String(acc.dailyTransferLimit),
      maxSingleTransaction: String(acc.maxSingleTransaction),
      minBalance: String(acc.minBalance),
    });
  };

  const commitSaveEdit = async () => {
    if (!editTarget) return;
    try {
      await updateBankAccount({
        accountId: editTarget._id,
        accountType: editForm.accountType,
        status: editForm.status,
        dailyTransferLimit: Number(editForm.dailyTransferLimit),
        maxSingleTransaction: Number(editForm.maxSingleTransaction),
        minBalance: Number(editForm.minBalance),
      }).unwrap();

      toast.success("Account details and limits updated.");
      setEditTarget(null);
    } catch (err) {
      const msg =
        err && typeof err === "object" && "data" in err
          ? (err.data as { message?: string })?.message
          : undefined;
      toast.error(msg || "Update failed.");
    } finally {
      setConfirmAction(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;

    const isDestructiveStatusChange =
      editForm.status !== editTarget.status &&
      (editForm.status === "Frozen" || editForm.status === "Closed");

    if (isDestructiveStatusChange) {
      setConfirmAction({
        title:
          editForm.status === "Closed"
            ? "Close Bank Account?"
            : "Freeze Bank Account?",
        description:
          editForm.status === "Closed"
            ? `You are about to permanently mark account ${editTarget.accountNumber} as Closed and apply the updated limits. Proceed?`
            : `You are about to mark account ${editTarget.accountNumber} as Frozen, restricting transactions.`,
        confirmLabel:
          editForm.status === "Closed" ? "Close Account & Save" : "Freeze & Save",
        tone: "danger",
        onProceed: commitSaveEdit,
      });
      return;
    }

    await commitSaveEdit();
  };

  const totalLiquidity = accounts.reduce((sum, a) => sum + (a.balance || 0), 0);
  const frozenCount = accounts.filter((a) => a.status === "Frozen").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Bank Account Administration
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create accounts, freeze/unfreeze or close accounts, and configure
            per-account transaction limits.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0]"
        >
          <Plus className="h-4 w-4" />
          Create Bank Account
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Accounts
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
            {accounts.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Combined Deposits Balance
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82] dark:text-emerald-400">
            {formatCurrency(totalLiquidity)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Frozen Accounts
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A] dark:text-amber-400">
            {frozenCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Search by account number, owner name, or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by account number, owner name, or email..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 pl-10 pr-4 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
            />
          </div>

          <select
            aria-label="Filter by account type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Account Types</option>
            <option value="Savings">Savings</option>
            <option value="Current">Current</option>
            <option value="Business">Business</option>
          </select>

          <select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Frozen">Frozen</option>
            <option value="Closed">Closed</option>
          </select>

          <button
            type="button"
            aria-label="Refresh bank accounts"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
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
              <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Account Number</th>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5">Balance</th>
                  <th className="px-5 py-3.5">Limits (Daily / Single)</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAccounts.map((acc) => {
                  const owner = userMap.get(acc.userId);
                  return (
                    <tr
                      key={acc._id}
                      className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono font-bold text-[#1B2330] dark:text-slate-100">
                          {acc.accountNumber}
                        </p>
                        <p className="text-xs font-semibold text-[#3C9E82] dark:text-emerald-400">
                          {acc.accountType}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                          {owner?.name || "Customer"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {owner?.email || acc.userId}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-extrabold text-[#1B2330] dark:text-slate-100">
                        {formatCurrency(acc.balance)}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                        <p>Daily: {formatCurrency(acc.dailyTransferLimit)}</p>
                        <p className="text-slate-400">
                          Max Tx: {formatCurrency(acc.maxSingleTransaction)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            acc.status === "Active"
                              ? "bg-emerald-50 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                              : acc.status === "Frozen"
                              ? "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {acc.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {acc.status !== "Closed" && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => requestFreezeToggle(acc)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 ${
                                acc.status === "Frozen"
                                  ? "bg-[#88D8BE] text-[#1B2330] hover:bg-[#73CCB0]"
                                  : "border border-amber-200 bg-amber-50 text-[#D49B1A] hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                              }`}
                            >
                              {acc.status === "Frozen" ? (
                                <>
                                  <PlayCircle className="h-3.5 w-3.5" />
                                  Unfreeze
                                </>
                              ) : (
                                <>
                                  <Snowflake className="h-3.5 w-3.5" />
                                  Freeze
                                </>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1B2330] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5 text-[#3C9E82]" />
                            Edit / Limits
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Landmark className="h-5 w-5 text-[#3C9E82]" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Create Bank Account
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close create account modal"
                onClick={() => setShowCreateModal(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  KYC-Verified Customer *
                </label>
                <select
                  required
                  aria-label="Select KYC verified customer"
                  value={createForm.userId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, userId: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                >
                  <option value="">Select verified customer...</option>
                  {verifiedCustomers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name || "Unnamed"} ({u.email})
                    </option>
                  ))}
                </select>
                {verifiedCustomers.length === 0 && (
                  <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                    No KYC-verified customers found yet. Verify a customer profile
                    before opening an account.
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
                      accountType: e.target.value as "Savings" | "Current" | "Business",
                    })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                >
                  <option value="Savings">Savings Account</option>
                  <option value="Current">Current Account</option>
                  <option value="Business">Business Account</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Initial Opening Deposit (USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label="Initial opening deposit"
                  value={createForm.initialDeposit}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, initialDeposit: e.target.value })
                  }
                  placeholder="0.00"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3.5 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || verifiedCustomers.length === 0}
                  className="h-10 cursor-pointer rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                >
                  {isCreating ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Account Info & Limits Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Account Controls &amp; Limits
                </h2>
                <p className="font-mono text-xs text-slate-400">
                  {editTarget.accountNumber}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close edit account modal"
                onClick={() => setEditTarget(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Account Type
                  </label>
                  <select
                    aria-label="Edit account type"
                    value={editForm.accountType}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        accountType: e.target.value as
                          | "Savings"
                          | "Current"
                          | "Business",
                      })
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Savings">Savings</option>
                    <option value="Current">Current</option>
                    <option value="Business">Business</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Status
                  </label>
                  <select
                    aria-label="Edit account status"
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        status: e.target.value as "Active" | "Frozen" | "Closed",
                      })
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#1B2330] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value="Active">Active (Operate)</option>
                    <option value="Frozen">Frozen (Restrict Tx)</option>
                    <option value="Closed">Closed (Deactivated)</option>
                  </select>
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
                  value={editForm.dailyTransferLimit}
                  onChange={(e) =>
                    setEditForm({ ...editForm, dailyTransferLimit: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3.5 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Max Single Transaction Limit (USD)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  aria-label="Max single transaction limit"
                  value={editForm.maxSingleTransaction}
                  onChange={(e) =>
                    setEditForm({ ...editForm, maxSingleTransaction: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3.5 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Minimum Required Balance (USD)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  aria-label="Minimum required balance"
                  value={editForm.minBalance}
                  onChange={(e) =>
                    setEditForm({ ...editForm, minBalance: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3.5 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="h-10 cursor-pointer rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                >
                  {isUpdating ? "Saving..." : "Save Limits"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ""}
        description={confirmAction?.description || ""}
        confirmLabel={confirmAction?.confirmLabel || "Confirm"}
        tone={confirmAction?.tone || "primary"}
        loading={isUpdating}
        onConfirm={() => {
          confirmAction?.onProceed();
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}