"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  ShieldCheck,
  Ban,
  CheckCircle2,
  PowerOff,
  Eye,
  X,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Snowflake,
  PlayCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminUsersQuery,
  useGetAdminUserDetailQuery,
  useGetAdminTransactionsQuery,
  useUpdateUserStatusMutation,
  useUpdateBankAccountMutation,
  type AdminUserRecord,
  type BankAccountRecord,
} from "@/store/api/adminApi";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "deactivated" | "blocked"
  >("all");

  // Modal state
  const [modalUserId, setModalUserId] = useState<string | null>(null);
  const [txPage, setTxPage] = useState(1);

  // Confirmation Dialog state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone: "primary" | "danger";
    action: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data: rawUsers = [], isLoading: loading } = useGetAdminUsersQuery({
    search: debouncedSearch,
  });

  const { data: userDetail, isLoading: loadingDetail } = useGetAdminUserDetailQuery(
    modalUserId || "",
    { skip: !modalUserId }
  );

  const { data: txData } = useGetAdminTransactionsQuery(
    { userId: modalUserId || "", page: txPage, limit: 8 },
    { skip: !modalUserId }
  );

  const [updateUserStatus, { isLoading: isUpdatingUser }] =
    useUpdateUserStatusMutation();
  const [updateBankAccount, { isLoading: isUpdatingAcc }] =
    useUpdateBankAccountMutation();

  const customers = useMemo(
    () =>
      rawUsers.filter(
        (u) => !u.role || u.role === "customer" || u.role === "user"
      ),
    [rawUsers]
  );

  const filteredCustomers = useMemo(
    () =>
      customers.filter((c) => {
        if (statusFilter === "all") return true;
        return (c.status || "active") === statusFilter;
      }),
    [customers, statusFilter]
  );

  const requestCustomerStatusChange = (
    customer: AdminUserRecord,
    nextStatus: "active" | "deactivated" | "blocked"
  ) => {
    const labelMap = {
      active: "Activate",
      deactivated: "Deactivate",
      blocked: "Block",
    };

    const descMap = {
      active: `Restore full banking access for ${customer.name || customer.email}?`,
      deactivated: `Deactivating ${customer.name || customer.email} will prevent them from signing in and transacting until reactivated.`,
      blocked: `Blocking ${customer.name || customer.email} immediately locks their profile due to suspicious or restricted activity.`,
    };

    setConfirmState({
      title: `${labelMap[nextStatus]} Customer Profile?`,
      description: descMap[nextStatus],
      confirmLabel: `${labelMap[nextStatus]} Customer`,
      tone: nextStatus === "active" ? "primary" : "danger",
      action: async () => {
        try {
          await updateUserStatus({
            userId: customer._id,
            status: nextStatus,
          }).unwrap();
          toast.success(`Customer marked as ${nextStatus}.`);
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Error updating customer status.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const requestAccountFreezeToggle = (acc: BankAccountRecord) => {
    const nextStatus = acc.status === "Frozen" ? "Active" : "Frozen";
    setConfirmState({
      title: nextStatus === "Frozen" ? "Freeze Bank Account?" : "Unfreeze Bank Account?",
      description:
        nextStatus === "Frozen"
          ? `Freezing ${acc.accountNumber} will block transfers and withdrawals from this account.`
          : `Unfreezing ${acc.accountNumber} will restore normal operations.`,
      confirmLabel: nextStatus === "Frozen" ? "Freeze Account" : "Unfreeze Account",
      tone: nextStatus === "Frozen" ? "danger" : "primary",
      action: async () => {
        try {
          await updateBankAccount({
            accountId: acc._id,
            status: nextStatus,
          }).unwrap();
          toast.success(
            `Account ${acc.accountNumber} ${
              nextStatus === "Frozen" ? "frozen" : "activated"
            }.`
          );
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Account update failed.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const selectedUser = userDetail?.user || null;
  const selectedAccounts = userDetail?.accounts || [];
  const txHistory = txData?.data || [];
  const txTotalPages = txData?.pagination?.totalPages || 1;
  const txTotalItems = txData?.pagination?.totalItems || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#1B2330]/[0.08] pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#1B2330] sm:text-3xl dark:text-slate-100">
            <Users className="h-6 w-6 text-[#3C9E82]" />
            Manage Customers
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search profiles, inspect transaction history, and activate, deactivate, or
            block suspicious customers.
          </p>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            aria-label="Search customers by name, email, phone, or NID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or NID..."
            className="w-full rounded-xl border border-[#1B2330]/[0.08] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <select
          aria-label="Filter customers by account status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "active" | "deactivated" | "blocked"
            )
          }
          className="h-10 rounded-xl border border-[#1B2330]/[0.08] bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="deactivated">Deactivated</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {/* Customers Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading customer directory...
          </p>
        ) : filteredCustomers.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No customers matched your filter.
          </p>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-[#EFF6F3]/40 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">KYC</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {filteredCustomers.map((c) => {
                const status = c.status || "active";
                return (
                  <tr
                    key={c._id}
                    className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-bold text-[#1B2330] dark:text-slate-100">
                      {c.name || "Unnamed Customer"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                      <p>{c.email}</p>
                      {c.phone && (
                        <p className="text-[11px] text-slate-400">{c.phone}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 font-medium text-[#3C9E82] dark:text-emerald-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {c.kycVerified || c.verificationStatus === "verified"
                          ? "Verified"
                          : c.verificationStatus || "Incomplete"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-bold capitalize ${
                          status === "active"
                            ? "text-[#3C9E82] dark:text-emerald-400"
                            : status === "blocked"
                            ? "text-red-600 dark:text-rose-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="space-x-2 whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setTxPage(1);
                          setModalUserId(c._id);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-[#1B2330] transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#3C9E82]" />
                        Details &amp; History
                      </button>
                      {status !== "active" && (
                        <button
                          type="button"
                          disabled={isUpdatingUser}
                          onClick={() => requestCustomerStatusChange(c, "active")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EFF6F3] px-3 py-1.5 font-semibold text-[#3C9E82] transition hover:bg-[#88D8BE] hover:text-[#1B2330] disabled:opacity-50 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-[#88D8BE] dark:hover:text-[#1B2330]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Activate
                        </button>
                      )}
                      {status !== "deactivated" && (
                        <button
                          type="button"
                          disabled={isUpdatingUser}
                          onClick={() => requestCustomerStatusChange(c, "deactivated")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-[#D49B1A] transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                        >
                          <PowerOff className="h-3.5 w-3.5" />
                          Deactivate
                        </button>
                      )}
                      {status !== "blocked" && (
                        <button
                          type="button"
                          disabled={isUpdatingUser}
                          onClick={() => requestCustomerStatusChange(c, "blocked")}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Block
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer Profile & Transaction History Modal */}
      {modalUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Customer Profile &amp; Transaction History
              </h2>
              <button
                type="button"
                aria-label="Close customer profile modal"
                onClick={() => setModalUserId(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingDetail || !selectedUser ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
              </div>
            ) : (
              <div className="space-y-6 p-6 text-xs">
                {/* Profile Header + Quick Status Controls */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#EFF6F3]/70 p-4 sm:flex-row sm:items-center dark:bg-slate-800/70">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#1B2330] dark:text-slate-100">
                        {selectedUser.name || "Unnamed Customer"}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          (selectedUser.status || "active") === "active"
                            ? "bg-emerald-50 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                            : selectedUser.status === "blocked"
                            ? "bg-red-50 text-red-600 dark:bg-rose-500/15 dark:text-rose-300"
                            : "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {selectedUser.status || "active"}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {selectedUser.email}
                      {selectedUser.phone ? ` · ${selectedUser.phone}` : ""}
                      {selectedUser.city ? ` · ${selectedUser.city}` : ""}
                    </p>
                    {selectedUser.nationalId && (
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        NID: {selectedUser.nationalId}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(selectedUser.status || "active") !== "active" && (
                      <button
                        type="button"
                        disabled={isUpdatingUser}
                        onClick={() =>
                          requestCustomerStatusChange(selectedUser, "active")
                        }
                        className="cursor-pointer rounded-lg bg-[#88D8BE] px-3 py-1.5 font-bold text-[#1B2330] hover:bg-[#73CCB0]"
                      >
                        Activate
                      </button>
                    )}
                    {selectedUser.status !== "deactivated" && (
                      <button
                        type="button"
                        disabled={isUpdatingUser}
                        onClick={() =>
                          requestCustomerStatusChange(selectedUser, "deactivated")
                        }
                        className="cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-bold text-[#D49B1A] hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25"
                      >
                        Deactivate
                      </button>
                    )}
                    {selectedUser.status !== "blocked" && (
                      <button
                        type="button"
                        disabled={isUpdatingUser}
                        onClick={() =>
                          requestCustomerStatusChange(selectedUser, "blocked")
                        }
                        className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white hover:bg-red-700"
                      >
                        Block Customer
                      </button>
                    )}
                  </div>
                </div>

                {/* Linked Bank Accounts */}
                <div>
                  <h4 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    <Wallet className="h-4 w-4 text-[#3C9E82]" />
                    Bank Accounts ({selectedAccounts.length})
                  </h4>
                  {selectedAccounts.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      No bank accounts found for this customer.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {selectedAccounts.map((acc) => (
                        <div
                          key={acc._id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-700 dark:bg-slate-800/40"
                        >
                          <div>
                            <p className="font-bold text-[#3C9E82] dark:text-emerald-400">
                              {acc.accountType} · {acc.status}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {acc.accountNumber}
                            </p>
                            <p className="mt-1 text-sm font-extrabold text-[#1B2330] dark:text-slate-100">
                              {formatCurrency(acc.balance)}
                            </p>
                          </div>
                          {acc.status !== "Closed" && (
                            <button
                              type="button"
                              disabled={isUpdatingAcc}
                              onClick={() => requestAccountFreezeToggle(acc)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold disabled:opacity-50 ${
                                acc.status === "Frozen"
                                  ? "bg-[#88D8BE] text-[#1B2330]"
                                  : "border border-amber-200 bg-amber-50 text-[#D49B1A] dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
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
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Full Paginated Transaction History */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                      Transaction History ({txTotalItems})
                    </h4>
                  </div>

                  {txHistory.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      No transactions recorded for this customer.
                    </p>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {txHistory.map((tx) => (
                          <div
                            key={tx._id}
                            className="flex items-center justify-between px-4 py-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#1B2330] dark:text-slate-100">
                                  {tx.type}
                                </span>
                                {tx.isSuspicious && (
                                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-600 dark:bg-rose-500/15 dark:text-rose-300">
                                    Suspicious
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-[11px] text-slate-400">
                                {tx.transactionId} · {tx.description}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-extrabold text-[#1B2330] dark:text-slate-100">
                                {formatCurrency(tx.amount)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {new Date(tx.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {txTotalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Page {txPage} of {txTotalPages}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Previous customer transactions page"
                              disabled={txPage <= 1}
                              onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1B2330] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Next customer transactions page"
                              disabled={txPage >= txTotalPages}
                              onClick={() =>
                                setTxPage((p) => Math.min(txTotalPages, p + 1))
                              }
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1B2330] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel={confirmState?.confirmLabel || "Confirm"}
        tone={confirmState?.tone || "primary"}
        loading={isUpdatingUser || isUpdatingAcc}
        onConfirm={() => {
          confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}