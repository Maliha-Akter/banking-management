"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  Search,
  ShieldCheck,
  Ban,
  CheckCircle2,
  UserPlus,
  X,
  RefreshCw,
} from "lucide-react";
import { toast } from "react-toastify";
import { authClient } from "@/app/lib/auth-client";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminUsersQuery,
  useUpdateUserStatusMutation,
  type AdminUserRecord,
} from "@/store/api/adminApi";

export default function AdminStaffPage() {
  const { data: session } = authClient.useSession();
  const currentUserId = session?.user?.id;

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleView, setRoleView] = useState<"staff" | "all">("staff");
  const [statusFilter, setStatusFilter] = useState("all");

  // Promote existing user to Staff modal
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [promoteUserId, setPromoteUserId] = useState("");

  // Confirmation dialog state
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

  const {
    data: allUsers = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAdminUsersQuery({ search: debouncedSearch });

  const [updateUserStatus, { isLoading: isUpdating }] = useUpdateUserStatusMutation();

  const requestUserUpdate = (
    member: AdminUserRecord,
    updates: {
      status?: "active" | "deactivated" | "blocked";
      role?: "admin" | "staff" | "customer";
      kycVerified?: boolean;
    },
    dialog: {
      title: string;
      description: string;
      confirmLabel: string;
      tone: "primary" | "danger";
    },
    successMsg: string
  ) => {
    setConfirmState({
      ...dialog,
      action: async () => {
        try {
          await updateUserStatus({
            userId: member._id,
            ...updates,
          }).unwrap();
          toast.success(successMsg);
        } catch (err) {
          const msg =
            err && typeof err === "object" && "data" in err
              ? (err.data as { message?: string })?.message
              : undefined;
          toast.error(msg || "Could not update user.");
        } finally {
          setConfirmState(null);
        }
      },
    });
  };

  const handlePromoteToStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteUserId) {
      toast.error("Please select a user to assign as Bank Staff.");
      return;
    }

    try {
      await updateUserStatus({
        userId: promoteUserId,
        role: "staff",
        status: "active",
        kycVerified: true,
        verificationStatus: "verified",
      }).unwrap();

      toast.success("User assigned to Bank Staff role.");
      setShowPromoteModal(false);
      setPromoteUserId("");
    } catch (err) {
      const msg =
        err && typeof err === "object" && "data" in err
          ? (err.data as { message?: string })?.message
          : undefined;
      toast.error(msg || "Could not promote user.");
    }
  };

  const staffList = useMemo(
    () => allUsers.filter((u) => u.role === "staff"),
    [allUsers]
  );

  const promotableUsers = useMemo(
    () => allUsers.filter((u) => !u.role || u.role === "customer" || u.role === "user"),
    [allUsers]
  );

  const displayedUsers = useMemo(() => {
    return allUsers.filter((u) => {
      if (roleView === "staff" && u.role !== "staff") return false;
      if (statusFilter !== "all" && (u.status || "active") !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [allUsers, roleView, statusFilter]);

  const activeStaffCount = staffList.filter(
    (s) => (s.status || "active") === "active"
  ).length;
  const suspendedStaffCount = staffList.length - activeStaffCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Staff &amp; Role Management
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage Bank Staff privileges, verify profiles, or promote registered
            users into staff roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPromoteModal(true)}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0]"
        >
          <UserPlus className="h-4 w-4" />
          Assign User as Staff
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Bank Staff
            </p>
            <Users className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
            {staffList.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Active Staff
            </p>
            <UserCheck className="h-4 w-4 text-[#3C9E82]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82] dark:text-emerald-400">
            {activeStaffCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Suspended / Blocked
            </p>
            <Ban className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A] dark:text-amber-400">
            {suspendedStaffCount}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-[#1B2330]/[0.08] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setDebouncedSearch(search.trim());
            }}
            className="flex flex-1 gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Search staff or users"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, or phone..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 pl-10 pr-4 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              className="h-10 cursor-pointer rounded-xl bg-[#1B2330] px-4 text-xs font-bold text-white hover:bg-[#2A3547] dark:bg-[#88D8BE] dark:text-[#1B2330] dark:hover:bg-[#73CCB0]"
            >
              Search
            </button>
          </form>

          <select
            aria-label="Filter role view"
            value={roleView}
            onChange={(e) => setRoleView(e.target.value as "staff" | "all")}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="staff">Staff Only</option>
            <option value="all">All Roles (Staff, Admin, Customer)</option>
          </select>

          <select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#1B2330] outline-none focus:border-[#5EBFA2] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
            <option value="blocked">Blocked</option>
          </select>

          <button
            type="button"
            aria-label="Refresh staff list"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Staff Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] bg-white dark:border-slate-800 dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
          </div>
        ) : displayedUsers.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching staff or user accounts found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-[#EFF6F3]/60 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Verification</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedUsers.map((member) => {
                  const isSelf = member._id === currentUserId;
                  const status = member.status || "active";
                  const normalizedRole =
                    member.role === "admin" || member.role === "staff"
                      ? member.role
                      : "customer";

                  return (
                    <tr
                      key={member._id}
                      className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#1B2330] dark:text-slate-100">
                          {member.name || "Unnamed User"}{" "}
                          {isSelf && (
                            <span className="ml-1 rounded bg-[#EFF6F3] px-1.5 py-0.5 text-[10px] font-bold text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {member.email}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`Change role for ${member.email}`}
                          disabled={isSelf || isUpdating}
                          value={normalizedRole}
                          onChange={(e) => {
                            const nextRole = e.target.value as
                              | "admin"
                              | "staff"
                              | "customer";
                            if (nextRole === normalizedRole) return;
                            requestUserUpdate(
                              member,
                              { role: nextRole },
                              {
                                title: `Change Role to ${nextRole.toUpperCase()}?`,
                                description:
                                  nextRole === "admin"
                                    ? `Granting Administrator privileges gives ${
                                        member.name || member.email
                                      } full control over bank policies, loans, and accounts.`
                                    : `Change ${
                                        member.name || member.email
                                      }'s role from ${normalizedRole} to ${nextRole}?`,
                                confirmLabel: `Set Role: ${nextRole}`,
                                tone: nextRole === "admin" ? "danger" : "primary",
                              },
                              `Role updated to ${nextRole}.`
                            );
                          }}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold capitalize text-[#1B2330] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="staff">Staff</option>
                          <option value="customer">Customer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize ${
                            status === "active"
                              ? "bg-emerald-50 text-[#3C9E82] dark:bg-emerald-500/15 dark:text-emerald-300"
                              : status === "blocked"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                              : "bg-amber-50 text-[#D49B1A] dark:bg-amber-500/15 dark:text-amber-300"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {member.kycVerified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3C9E82] dark:text-emerald-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() =>
                              requestUserUpdate(
                                member,
                                { kycVerified: true },
                                {
                                  title: "Mark Profile as Verified?",
                                  description: `Confirm identity verification for ${
                                    member.name || member.email
                                  }?`,
                                  confirmLabel: "Verify Profile",
                                  tone: "primary",
                                },
                                "Profile marked verified."
                              )
                            }
                            className="cursor-pointer text-xs font-semibold text-[#D49B1A] hover:underline dark:text-amber-400"
                          >
                            Verify Now
                          </button>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {status !== "active" ? (
                            <button
                              type="button"
                              disabled={isSelf || isUpdating}
                              onClick={() =>
                                requestUserUpdate(
                                  member,
                                  { status: "active" },
                                  {
                                    title: "Activate Member Account?",
                                    description: `Restore active access for ${
                                      member.name || member.email
                                    }?`,
                                    confirmLabel: "Activate",
                                    tone: "primary",
                                  },
                                  "Account activated."
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#88D8BE] px-3 py-1.5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Activate
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isSelf || isUpdating}
                                onClick={() =>
                                  requestUserUpdate(
                                    member,
                                    { status: "deactivated" },
                                    {
                                      title: "Deactivate Member Account?",
                                      description: `Deactivating ${
                                        member.name || member.email
                                      } suspends their sign-in access until reactivated.`,
                                      confirmLabel: "Deactivate",
                                      tone: "danger",
                                    },
                                    "Staff member deactivated."
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                Deactivate
                              </button>
                              <button
                                type="button"
                                disabled={isSelf || isUpdating}
                                onClick={() =>
                                  requestUserUpdate(
                                    member,
                                    { status: "blocked" },
                                    {
                                      title: "Block Member Account?",
                                      description: `Blocking ${
                                        member.name || member.email
                                      } immediately locks their account and revokes access.`,
                                      confirmLabel: "Block Account",
                                      tone: "danger",
                                    },
                                    "Account blocked."
                                  )
                                }
                                className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                              >
                                Block
                              </button>
                            </>
                          )}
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

      {/* Assign User as Staff Modal */}
      {showPromoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 p-4 backdrop-blur-xs dark:bg-slate-950/70">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Assign User as Bank Staff
              </h2>
              <button
                type="button"
                aria-label="Close assign staff modal"
                onClick={() => setShowPromoteModal(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePromoteToStaff} className="space-y-4 p-6">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select a registered user to grant Bank Staff privileges, or have new
                employees register via{" "}
                <span className="font-mono text-[#1B2330] dark:text-slate-200">
                  /auth/register
                </span>{" "}
                selecting Bank Staff.
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Select User Account *
                </label>
                <select
                  required
                  aria-label="Select user to assign as staff"
                  value={promoteUserId}
                  onChange={(e) => setPromoteUserId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#EFF6F3]/40 px-3 text-sm text-[#1B2330] outline-none focus:border-[#5EBFA2] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
                >
                  <option value="">Choose a user...</option>
                  {promotableUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name || "Unnamed"} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPromoteModal(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="h-10 cursor-pointer rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50"
                >
                  {isUpdating ? "Updating..." : "Grant Staff Role"}
                </button>
              </div>
            </form>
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
        loading={isUpdating}
        onConfirm={() => {
          confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}