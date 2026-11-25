"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  Search,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
  Phone,
  MapPin,
  Mail,
  Wallet,
  RefreshCw,
  Clock,
  FileText,
  AlertTriangle,
  Download,
  Landmark,
  Info,
  KeyRound,
  Copy,
} from "lucide-react";
import { toast } from "react-toastify";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  useGetAdminUsersQuery,
  useGetAdminUserDetailQuery,
  useRegisterWalkInCustomerMutation,
  useUpdateUserStatusMutation,
  useCreateBankAccountMutation,
  type AdminUserRecord,
} from "@/store/api/adminApi";

type VerificationStatus =
  | "incomplete"
  | "pending"
  | "verified"
  | "correction_required";

interface CustomerUser extends AdminUserRecord {
  dateOfBirth?: string;
  gender?: string;
  image?: string;
}

interface CustomerProfileDoc {
  userId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  nationalId?: string;
  occupation?: string;
  employmentStatus?: string;
  monthlyIncome?: number;
  profilePhotoUrl?: string;
  nidDocumentUrl?: string;
  nidDocumentName?: string;
  supportingDocumentUrl?: string;
  supportingDocumentName?: string;
  verificationStatus?: VerificationStatus;
  verificationNote?: string;
  submittedAt?: string;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount || 0
  );

function getEffectiveStatus(c: CustomerUser): VerificationStatus {
  if (c.verificationStatus) return c.verificationStatus;
  return c.kycVerified ? "verified" : "incomplete";
}

function generateTempPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let result = "Finova@";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function StaffCustomersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [kycFilter, setKycFilter] = useState<
    "all" | "pending" | "verified" | "correction_required" | "incomplete"
  >("all");

  // Register Customer Modal
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    nationalId: "",
  });

  // Created Credentials Confirmation Modal
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);

  // Direct Create Bank Account Modal
  const [accountTargetCustomer, setAccountTargetCustomer] =
    useState<CustomerUser | null>(null);
  const [newAccountType, setNewAccountType] = useState<
    "Savings" | "Current" | "Business"
  >("Savings");

  // Customer Details & KYC Review Modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null
  );
  const [noteDraft, setNoteDraft] = useState<{
    customerId: string;
    text: string;
  } | null>(null);

  // Confirm Dialog for KYC Verification / Correction
  const [pendingKycAction, setPendingKycAction] = useState<{
    customerId: string;
    customerName: string;
    decision: "verified" | "correction_required";
    note: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: rawUsers = [],
    isLoading,
    isFetching,
    refetch,
  } = useGetAdminUsersQuery({
    search: debouncedSearch || undefined,
  });

  const {
    data: selectedDetail,
    isLoading: isLoadingDetail,
    isFetching: isFetchingDetail,
  } = useGetAdminUserDetailQuery(selectedCustomerId || "", {
    skip: !selectedCustomerId,
  });

  const [registerWalkInCustomer, { isLoading: isSubmitting }] =
    useRegisterWalkInCustomerMutation();
  const [updateUserStatus, { isLoading: isUpdatingKyc }] =
    useUpdateUserStatusMutation();
  const [createBankAccount, { isLoading: isCreatingAccount }] =
    useCreateBankAccountMutation();

  const customers: CustomerUser[] = useMemo(() => {
    return (rawUsers as CustomerUser[]).filter(
      (u) => !u.role || u.role === "customer" || u.role === "user"
    );
  }, [rawUsers]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search.trim());
  };

  const handleRegisterCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password.trim().length < 8) {
      toast.error("Temporary login password must be at least 8 characters.");
      return;
    }

    try {
      const res = await registerWalkInCustomer(formData).unwrap();
      toast.success(res.message || "Customer registered & verified.");
      setCreatedCredentials({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: res.temporaryPassword || formData.password,
      });
      setShowRegisterModal(false);
      setFormData({
        name: "",
        email: "",
        password: "",
        phone: "",
        address: "",
        nationalId: "",
      });
      setShowPassword(false);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Registration failed."
      );
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    try {
      await navigator.clipboard.writeText(
        `Email: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.password}`
      );
      toast.success("Login credentials copied to clipboard.");
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  const requestKycAction = (
    customerId: string,
    customerName: string,
    decision: "verified" | "correction_required",
    note = ""
  ) => {
    if (decision === "correction_required" && !note.trim()) {
      toast.error(
        "Please enter a correction note explaining what needs updating."
      );
      return;
    }
    setPendingKycAction({
      customerId,
      customerName,
      decision,
      note: note.trim(),
    });
  };

  const handleConfirmKycAction = async () => {
    if (!pendingKycAction) return;
    const { customerId, decision, note } = pendingKycAction;

    try {
      await updateUserStatus({
        userId: customerId,
        verificationStatus: decision,
        verificationNote: decision === "correction_required" ? note : "",
      }).unwrap();

      toast.success(
        decision === "verified"
          ? "Customer KYC verified successfully."
          : "Correction request sent to customer."
      );

      if (decision === "correction_required") {
        setNoteDraft(null);
      }
      setPendingKycAction(null);
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "KYC update failed."
      );
    }
  };

  const handleCreateAccountForCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountTargetCustomer) return;

    try {
      const res = await createBankAccount({
        userId: accountTargetCustomer._id,
        accountType: newAccountType,
      }).unwrap();

      const createdNum = res.data?.accountNumber
        ? ` (#${res.data.accountNumber})`
        : "";
      toast.success(
        `${newAccountType} bank account opened${createdNum} with $0.00 balance.`
      );

      setAccountTargetCustomer(null);
      setNewAccountType("Savings");
    } catch (err) {
      toast.error(
        (err as { data?: { message?: string } })?.data?.message ||
          "Could not create account."
      );
    }
  };

  const filteredCustomers = customers.filter((c) => {
    const status = getEffectiveStatus(c);
    if (kycFilter === "all") return true;
    return status === kycFilter;
  });

  const verifiedCount = customers.filter(
    (c) => getEffectiveStatus(c) === "verified"
  ).length;
  const pendingReviewCount = customers.filter(
    (c) => getEffectiveStatus(c) === "pending"
  ).length;
  const incompleteOrCorrectionCount = customers.filter((c) =>
    ["incomplete", "correction_required"].includes(getEffectiveStatus(c))
  ).length;

  const renderStatusBadge = (customer: CustomerUser) => {
    const status = getEffectiveStatus(customer);
    if (status === "verified") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-xs font-bold text-[#3C9E82] dark:text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-xs font-bold text-[#D49B1A] dark:text-amber-300">
          <Clock className="h-3.5 w-3.5" />
          Pending Verification
        </span>
      );
    }
    if (status === "correction_required") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-400">
          <AlertTriangle className="h-3.5 w-3.5" />
          Correction Required
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300">
        <ShieldAlert className="h-3.5 w-3.5" />
        Incomplete
      </span>
    );
  };

  const detailProfile =
    (selectedDetail?.customerProfile as CustomerProfileDoc | null) || null;
  const detailUser =
    (selectedDetail?.user as CustomerUser | undefined) || undefined;
  const nidUrl =
    detailProfile?.nidDocumentUrl || detailUser?.nidDocumentUrl || "";
  const supportUrl =
    detailProfile?.supportingDocumentUrl ||
    detailUser?.supportingDocumentUrl ||
    "";
  const detailIsVerified = detailUser
    ? getEffectiveStatus(detailUser) === "verified"
    : false;

  const serverVerificationNote =
    detailProfile?.verificationNote || detailUser?.verificationNote || "";
  const correctionNote =
    noteDraft && noteDraft.customerId === selectedCustomerId
      ? noteDraft.text
      : serverVerificationNote;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B2330] dark:text-slate-100">
            Customer Management &amp; KYC Verification
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review submitted personal info and NID documents, verify profiles,
            register walk-in customers, or open bank accounts for verified
            customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormData((prev) => ({
              ...prev,
              password: prev.password || generateTempPassword(),
            }));
            setShowRegisterModal(true);
          }}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-5 text-sm font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          Register Walk-In Customer
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setKycFilter("all")}
          className="cursor-pointer rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left transition hover:border-[#5EBFA2]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Customers
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#1B2330] dark:text-slate-100">
            {customers.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setKycFilter("pending")}
          className="cursor-pointer rounded-2xl border border-[#F2BE42]/50 dark:border-amber-700/50 bg-[#FFFDF5] dark:bg-amber-950/25 p-5 text-left transition hover:border-[#D49B1A]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9C6F08] dark:text-amber-300">
            Pending Verification
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#D49B1A]">
            {pendingReviewCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setKycFilter("verified")}
          className="cursor-pointer rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left transition hover:border-[#5EBFA2]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            KYC Verified
          </p>
          <p className="mt-2 text-2xl font-extrabold text-[#3C9E82]">
            {verifiedCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setKycFilter("correction_required")}
          className="cursor-pointer rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left transition hover:border-rose-300"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Incomplete / Correction
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-600 dark:text-slate-300">
            {incompleteOrCorrectionCount}
          </p>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Search customers by name, email, phone, or NID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, phone, or National ID..."
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 pl-10 pr-4 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-[#5EBFA2]/20"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-xl bg-[#1B2330] dark:bg-slate-800 px-4 text-xs font-bold text-white hover:bg-[#2A3547] dark:hover:bg-slate-700 cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter customers by verification status"
              value={kycFilter}
              onChange={(e) =>
                setKycFilter(
                  e.target.value as
                    | "all"
                    | "pending"
                    | "verified"
                    | "correction_required"
                    | "incomplete"
                )
              }
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
            >
              <option value="all">All Verification Status</option>
              <option value="pending">Pending Verification</option>
              <option value="verified">KYC Verified</option>
              <option value="correction_required">Correction Required</option>
              <option value="incomplete">Incomplete Profile</option>
            </select>

            <button
              type="button"
              aria-label="Refresh customers list"
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No customers match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 dark:border-slate-800 bg-[#EFF6F3]/60 dark:bg-slate-800/70 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Contact &amp; NID</th>
                  <th className="px-5 py-3.5">Verification Status</th>
                  <th className="px-5 py-3.5">Account State</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCustomers.map((customer) => {
                  const status = getEffectiveStatus(customer);
                  const displayName =
                    customer.name || customer.email || "Unnamed Customer";
                  const isBusy =
                    isUpdatingKyc &&
                    pendingKycAction?.customerId === customer._id;

                  return (
                    <tr
                      key={customer._id}
                      className="hover:bg-[#EFF6F3]/30 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#1B2330] dark:text-slate-100">
                          {displayName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {customer.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                        <p>{customer.phone || "No phone"}</p>
                        <p className="max-w-[220px] truncate text-slate-400 dark:text-slate-500">
                          {customer.nationalId
                            ? `NID: ${customer.nationalId}`
                            : "NID not submitted"}
                          {customer.city ? ` · ${customer.city}` : ""}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {renderStatusBadge(customer)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            customer.status === "blocked"
                              ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400"
                              : customer.status === "deactivated"
                                ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                : "bg-[#EFF6F3] dark:bg-emerald-950/50 text-[#1B2330] dark:text-emerald-300"
                          }`}
                        >
                          {customer.status || "active"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {status !== "verified" ? (
                            <button
                              type="button"
                              disabled={isUpdatingKyc}
                              onClick={() =>
                                requestKycAction(
                                  customer._id,
                                  displayName,
                                  "verified"
                                )
                              }
                              className="rounded-lg bg-[#88D8BE] px-3 py-1.5 text-xs font-bold text-[#1B2330] transition-colors hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                            >
                              {isBusy ? "Saving..." : "Verify"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAccountTargetCustomer(customer);
                                setNewAccountType("Savings");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6F3] dark:bg-emerald-950/60 px-3 py-1.5 text-xs font-bold text-[#3C9E82] dark:text-emerald-300 transition-colors hover:bg-[#88D8BE]/40 cursor-pointer"
                            >
                              <Landmark className="h-3.5 w-3.5" />
                              Create Account
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setNoteDraft(null);
                              setSelectedCustomerId(customer._id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#3C9E82]" />
                            Review Profile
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

      {/* Register Walk-in Customer Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Register Walk-In Customer
              </h2>
              <button
                type="button"
                aria-label="Close register customer modal"
                onClick={() => setShowRegisterModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1B2330] dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterCustomer} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  aria-label="Customer full legal name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g. Rahim Ahmed"
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  aria-label="Customer email address"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="rahim@example.com"
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                    Temporary Login Password *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        password: generateTempPassword(),
                      })
                    }
                    className="text-[11px] font-bold text-[#3C9E82] hover:underline cursor-pointer"
                  >
                    Auto-Generate
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    aria-label="Temporary login password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="Minimum 8 characters"
                    className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 pl-10 pr-10 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2330] dark:hover:text-slate-100 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                  The customer will use this email and password to sign in.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Phone Number
                </label>
                <input
                  type="tel"
                  aria-label="Customer phone number"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="017XXXXXXXX"
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  National ID
                </label>
                <input
                  type="text"
                  aria-label="Customer National ID"
                  value={formData.nationalId}
                  onChange={(e) =>
                    setFormData({ ...formData, nationalId: e.target.value })
                  }
                  placeholder="NID number"
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Residential Address
                </label>
                <input
                  type="text"
                  aria-label="Customer residential address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Dhaka, Bangladesh"
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3.5 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#EFF6F3] dark:bg-emerald-950/50 p-3 text-xs text-[#1B2330] dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3C9E82]" />
                <span>
                  Staff-registered profiles are created with login credentials
                  and marked KYC Verified.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Registering..." : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Walk-In Credentials Confirmation Modal */}
      {createdCredentials && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#3C9E82]" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Customer Account Ready
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close credentials confirmation modal"
                onClick={() => setCreatedCredentials(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Share these login credentials with{" "}
                <strong className="text-[#1B2330] dark:text-slate-100">
                  {createdCredentials.name}
                </strong>{" "}
                so they can sign in immediately:
              </p>

              <div className="space-y-2 rounded-2xl bg-[#EFF6F3]/80 dark:bg-slate-800/80 p-4">
                <div>
                  <span className="text-slate-400">Login Email</span>
                  <p className="font-mono text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    {createdCredentials.email}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Temporary Password</span>
                  <p className="font-mono text-sm font-bold text-[#3C9E82]">
                    {createdCredentials.password}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 font-bold text-[#1B2330] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5 text-[#3C9E82]" />
                  Copy Credentials
                </button>
                <button
                  type="button"
                  onClick={() => setCreatedCredentials(null)}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 font-bold text-[#1B2330] hover:bg-[#73CCB0] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Direct Create Bank Account Modal */}
      {accountTargetCustomer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <Landmark className="h-5 w-5 text-[#3C9E82]" />
                <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                  Create Bank Account
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close create bank account modal"
                onClick={() => setAccountTargetCustomer(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAccountForCustomer}
              className="space-y-4 p-6"
            >
              <div className="space-y-1 rounded-2xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    {accountTargetCustomer.name || "Customer"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-[#3C9E82]">
                    <ShieldCheck className="h-3 w-3" />
                    KYC Verified
                  </span>
                </div>
                <p className="text-slate-500 dark:text-slate-400">
                  {accountTargetCustomer.email}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1B2330] dark:text-slate-200">
                  Account Type *
                </label>
                <select
                  aria-label="Select bank account type"
                  value={newAccountType}
                  onChange={(e) =>
                    setNewAccountType(
                      e.target.value as "Savings" | "Current" | "Business"
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800 px-3 text-sm text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2] focus:bg-white dark:focus:bg-slate-900"
                >
                  <option value="Savings">Savings Account</option>
                  <option value="Current">Current Account</option>
                  <option value="Business">Business Account</option>
                </select>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-[#EFF6F3] dark:bg-emerald-950/50 p-3 text-xs text-[#1B2330] dark:text-emerald-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3C9E82]" />
                <span>
                  A unique 12-digit account number will be generated immediately
                  with an initial balance of <strong>$0.00</strong>.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAccountTargetCustomer(null)}
                  className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingAccount}
                  className="h-10 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                >
                  {isCreatingAccount
                    ? "Creating..."
                    : "Create Bank Account ($0)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer KYC Review & Profile Modal */}
      {selectedCustomerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4">
              <h2 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                Customer Verification &amp; Profile Review
              </h2>
              <button
                type="button"
                aria-label="Close customer detail modal"
                onClick={() => {
                  setSelectedCustomerId(null);
                  setNoteDraft(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1B2330] dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isLoadingDetail ||
            isFetchingDetail ||
            !selectedDetail ||
            !detailUser ? (
              <div className="flex items-center justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
              </div>
            ) : (
              <div className="space-y-6 p-6">
                {/* Summary Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#EFF6F3]/70 dark:bg-slate-800/70 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    {(detailProfile?.profilePhotoUrl || detailUser.image) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={detailProfile?.profilePhotoUrl || detailUser.image}
                        alt={detailUser.name || "Customer photo"}
                        className="h-14 w-14 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 object-cover"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                          {detailProfile?.fullName || detailUser.name}
                        </h3>
                        {renderStatusBadge(detailUser)}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-[#3C9E82]" />
                          {detailUser.email}
                        </span>
                        {(detailProfile?.phone || detailUser.phone) && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5 text-[#3C9E82]" />
                            {detailProfile?.phone || detailUser.phone}
                          </span>
                        )}
                        {(detailProfile?.city || detailUser.city) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#3C9E82]" />
                            {detailProfile?.city || detailUser.city}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submitted Personal Information Grid */}
                <div>
                  <h4 className="mb-3 text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    Personal Details
                  </h4>
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">
                        Date of Birth
                      </span>
                      <span className="mt-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.dateOfBirth ||
                          detailUser.dateOfBirth ||
                          "—"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">Gender</span>
                      <span className="mt-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.gender || detailUser.gender || "—"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">National ID</span>
                      <span className="mt-1 block font-mono font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.nationalId ||
                          detailUser.nationalId ||
                          "—"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">Occupation</span>
                      <span className="mt-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.occupation ||
                          detailUser.occupation ||
                          "—"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">City</span>
                      <span className="mt-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.city || detailUser.city || "—"}
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-3">
                      <span className="block text-slate-400">Address</span>
                      <span className="mt-1 block font-bold text-[#1B2330] dark:text-slate-100">
                        {detailProfile?.address || detailUser.address || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Uploaded Identity Verification Documents */}
                <div>
                  <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    <FileText className="h-4 w-4 text-[#3C9E82]" />
                    Uploaded Identity Documents
                  </h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1B2330] dark:text-slate-100">
                          NID Document
                        </span>
                        {nidUrl ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            Submitted
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-700 dark:text-amber-400">
                            Missing
                          </span>
                        )}
                      </div>
                      {nidUrl ? (
                        <>
                          {nidUrl.startsWith("data:image/") && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={nidUrl}
                              alt="NID Document Preview"
                              className="h-36 w-full rounded-lg border border-slate-100 dark:border-slate-800 object-cover"
                            />
                          )}
                          <a
                            href={nidUrl}
                            download={
                              detailProfile?.nidDocumentName || "nid-document"
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3C9E82] hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {detailProfile?.nidDocumentName ||
                              "View / Download NID"}
                          </a>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          No NID uploaded.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1B2330] dark:text-slate-100">
                          Supporting Document
                        </span>
                        <span className="font-medium text-slate-400">
                          {supportUrl ? "Submitted" : "Optional"}
                        </span>
                      </div>
                      {supportUrl ? (
                        <>
                          {supportUrl.startsWith("data:image/") && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={supportUrl}
                              alt="Supporting Document Preview"
                              className="h-36 w-full rounded-lg border border-slate-100 dark:border-slate-800 object-cover"
                            />
                          )}
                          <a
                            href={supportUrl}
                            download={
                              detailProfile?.supportingDocumentName ||
                              "supporting-document"
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3C9E82] hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {detailProfile?.supportingDocumentName ||
                              "View / Download Supporting Doc"}
                          </a>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          No supporting document attached.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Staff Verification Action Panel */}
                <div className="space-y-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#EFF6F3]/40 dark:bg-slate-800/50 p-4">
                  <label className="block text-xs font-bold text-[#1B2330] dark:text-slate-100">
                    Staff Verification Decision / Correction Note
                  </label>
                  <textarea
                    rows={2}
                    aria-label="Correction or verification note"
                    value={correctionNote}
                    onChange={(e) => {
                      if (selectedCustomerId) {
                        setNoteDraft({
                          customerId: selectedCustomerId,
                          text: e.target.value,
                        });
                      }
                    }}
                    placeholder="If requesting corrections, specify what is missing or unclear (e.g. Blurry NID photo, address mismatch)..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs text-[#1B2330] dark:text-slate-100 outline-none focus:border-[#5EBFA2]"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={isUpdatingKyc}
                      onClick={() =>
                        requestKycAction(
                          detailUser._id,
                          detailProfile?.fullName ||
                            detailUser.name ||
                            detailUser.email ||
                            "Customer",
                          "correction_required",
                          correctionNote
                        )
                      }
                      className="h-9 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-4 text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950 disabled:opacity-50 cursor-pointer"
                    >
                      Flag / Request Correction
                    </button>
                    <button
                      type="button"
                      disabled={isUpdatingKyc}
                      onClick={() =>
                        requestKycAction(
                          detailUser._id,
                          detailProfile?.fullName ||
                            detailUser.name ||
                            detailUser.email ||
                            "Customer",
                          "verified"
                        )
                      }
                      className="h-9 rounded-full bg-[#88D8BE] px-5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] disabled:opacity-50 cursor-pointer"
                    >
                      {isUpdatingKyc &&
                      pendingKycAction?.customerId === detailUser._id
                        ? "Saving..."
                        : "Verify Information"}
                    </button>
                  </div>
                </div>

                {/* Linked Accounts + Direct Create Bank Account Action */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-[#1B2330] dark:text-slate-100">
                      <Wallet className="h-4 w-4 text-[#3C9E82]" />
                      Bank Accounts ({selectedDetail.accounts.length})
                    </h4>

                    {detailIsVerified && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountTargetCustomer(detailUser);
                          setNewAccountType("Savings");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#88D8BE] px-3.5 py-1.5 text-xs font-bold text-[#1B2330] hover:bg-[#73CCB0] cursor-pointer"
                      >
                        <Landmark className="h-3.5 w-3.5" />
                        Create Bank Account
                      </button>
                    )}
                  </div>

                  {selectedDetail.accounts.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      No bank accounts opened for this customer yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {selectedDetail.accounts.map((acc) => (
                        <div
                          key={acc._id}
                          className="rounded-xl border border-slate-200 dark:border-slate-700 p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#3C9E82]">
                              {acc.accountType}
                            </span>
                            <span className="rounded-full bg-[#EFF6F3] dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-semibold text-[#1B2330] dark:text-emerald-300">
                              {acc.status}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-2 text-lg font-extrabold text-[#1B2330] dark:text-slate-100">
                            {formatCurrency(acc.balance)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Transactions */}
                <div>
                  <h4 className="mb-3 text-sm font-bold text-[#1B2330] dark:text-slate-100">
                    Recent Activity ({selectedDetail.recentTransactions.length})
                  </h4>
                  {selectedDetail.recentTransactions.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No recent transactions.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      {selectedDetail.recentTransactions
                        .slice(0, 6)
                        .map((tx) => (
                          <div
                            key={tx._id}
                            className="flex items-center justify-between px-4 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#1B2330] dark:text-slate-100">
                                {tx.type}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {tx.transactionId}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-[#1B2330] dark:text-slate-100">
                                {formatCurrency(tx.amount)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {new Date(tx.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for KYC Decisions */}
      <ConfirmDialog
        open={Boolean(pendingKycAction)}
        title={
          pendingKycAction?.decision === "verified"
            ? "Verify Customer KYC"
            : "Request KYC Correction"
        }
        description={
          pendingKycAction?.decision === "verified"
            ? `Confirm KYC verification for ${pendingKycAction.customerName}? Once verified, this customer becomes eligible to open bank accounts and apply for loans.`
            : `Flag ${pendingKycAction?.customerName}'s KYC submission as correction required and notify the customer with your note?`
        }
        confirmLabel={
          pendingKycAction?.decision === "verified"
            ? "Verify Customer"
            : "Send Correction Request"
        }
        tone={
          pendingKycAction?.decision === "correction_required"
            ? "danger"
            : "primary"
        }
        loading={isUpdatingKyc}
        onConfirm={handleConfirmKycAction}
        onCancel={() => setPendingKycAction(null)}
      />
    </div>
  );
}