export type AppRole = "guest" | "customer" | "staff" | "admin";

export function normalizeRole(role?: string | null): Exclude<AppRole, "guest"> {
  if (role === "admin") return "admin";
  if (role === "staff") return "staff";
  return "customer";
}

/**
 * Rule 2: Validate destination strictly.
 * Only allows safe internal application paths starting with "/" (rejects "//", protocols, or auth loops).
 */
export function sanitizeReturnTo(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (/^\/[a-zA-Z]+:/i.test(trimmed)) return null;

  const pathOnly = trimmed.split("?")[0];
  if (pathOnly === "/auth/login" || pathOnly === "/auth/register") {
    return null;
  }
  return trimmed;
}

export function getDashboardPath(role?: string | null): string {
  const normalized = normalizeRole(role);
  if (normalized === "admin") return "/dashboard/admin";
  if (normalized === "staff") return "/dashboard/staff";
  return "/dashboard/customer";
}

export function buildLoginRedirectUrl(destination: string): string {
  const safe = sanitizeReturnTo(destination);
  if (!safe) return "/auth/login";
  return `/auth/login?returnTo=${encodeURIComponent(safe)}`;
}

export function isDestinationAllowedForRole(
  destination: string,
  role?: string | null
): boolean {
  const safe = sanitizeReturnTo(destination);
  if (!safe) return false;
  const path = safe.split("?")[0];
  const userRole = normalizeRole(role);

  if (path.startsWith("/dashboard/admin")) {
    return userRole === "admin";
  }
  if (path.startsWith("/dashboard/staff")) {
    return userRole === "staff" || userRole === "admin";
  }
  if (path.startsWith("/dashboard/customer")) {
    return userRole === "customer";
  }
  return true;
}

export interface ProtectedRouteConfig {
  id: string;
  label: string;
  customerHref: string;
  staffHref?: string;
  adminHref?: string;
  staffBlockedReason?: string;
  adminBlockedReason?: string;
  requiresVerifiedCustomer?: boolean;
}

export const BANKING_SERVICE_ROUTES: Record<string, ProtectedRouteConfig> = {
  accounts: {
    id: "accounts",
    label: "Bank Accounts",
    customerHref: "/dashboard/customer/accounts",
    staffHref: "/dashboard/staff/accounts",
    adminHref: "/dashboard/admin/accounts",
  },
  transfer: {
    id: "transfer",
    label: "Fund Transfer",
    customerHref: "/dashboard/customer/transfer",
    staffBlockedReason:
      "Fund transfers are customer-only banking actions. Use Staff Transactions to review or audit customer transfer activity.",
    adminBlockedReason:
      "Administrators oversee all bank transfers from Admin Transactions rather than submitting personal customer transfers.",
    staffHref: "/dashboard/staff/transactions",
    adminHref: "/dashboard/admin/transactions",
    requiresVerifiedCustomer: true,
  },
  deposits: {
    id: "deposits",
    label: "Deposits",
    customerHref: "/dashboard/customer/deposits",
    staffHref: "/dashboard/staff/requests",
    adminHref: "/dashboard/admin/transactions",
    requiresVerifiedCustomer: true,
  },
  withdrawals: {
    id: "withdrawals",
    label: "Withdrawals",
    customerHref: "/dashboard/customer/withdrawals",
    staffHref: "/dashboard/staff/requests",
    adminHref: "/dashboard/admin/transactions",
    requiresVerifiedCustomer: true,
  },
  transactions: {
    id: "transactions",
    label: "Transaction History",
    customerHref: "/dashboard/customer/transactions",
    staffHref: "/dashboard/staff/transactions",
    adminHref: "/dashboard/admin/transactions",
  },
  loans: {
    id: "loans",
    label: "Loan Services",
    customerHref: "/dashboard/customer/loans",
    staffHref: "/dashboard/staff/loans",
    adminHref: "/dashboard/admin/loans",
    requiresVerifiedCustomer: true,
  },
  statements: {
    id: "statements",
    label: "Account Statements",
    customerHref: "/dashboard/customer/transactions",
    staffHref: "/dashboard/staff/transactions",
    adminHref: "/dashboard/admin/transactions",
  },
};

export type AccountSlug = "savings" | "current" | "business";

export interface PublicAccountTypeInfo {
  slug: AccountSlug;
  apiType: "Savings" | "Current" | "Business";
  category: string;
  name: string;
  tagline: string;
  description: string;
  minBalanceText: string;
  dailyTransferLimitText: string;
  maxTransactionText: string;
  bestFor: string[];
  eligibility: string[];
}

export const ACCOUNT_TYPES_CATALOG: Record<AccountSlug, PublicAccountTypeInfo> = {
  savings: {
    slug: "savings",
    apiType: "Savings",
    category: "Personal Banking",
    name: "Savings Account",
    tagline: "Designed for individuals who want to manage and save their money.",
    description:
      "Build steady personal reserves with structured balance protection, clear monthly transaction tracking, and instant visibility across deposits and withdrawals.",
    minBalanceText: "৳500 minimum balance",
    dailyTransferLimitText: "৳100,000 daily transfer limit",
    maxTransactionText: "৳50,000 per single transfer",
    bestFor: [
      "Personal emergency funds and monthly salary saving",
      "Controlled daily outgoing transfers with PIN verification",
      "Simple deposit requests and printable transaction history",
    ],
    eligibility: [
      "Registered Finova customer profile",
      "Completed KYC identity verification",
      "Approved account request by Finova staff or admin",
    ],
  },
  current: {
    slug: "current",
    apiType: "Current",
    category: "Everyday Banking",
    name: "Current Account",
    tagline: "An account option for frequent financial transactions.",
    description:
      "Built for everyday payments, frequent transfers, and active cash flow management with higher transaction flexibility and real-time ledger updates.",
    minBalanceText: "৳1,000 minimum balance",
    dailyTransferLimitText: "৳250,000 daily transfer limit",
    maxTransactionText: "৳100,000 per single transfer",
    bestFor: [
      "Frequent daily fund transfers between Finova accounts",
      "Recurring bills, personal disbursements, and active cash flow",
      "Fast balance reconciliation and statement tracking",
    ],
    eligibility: [
      "Registered Finova customer profile",
      "Completed KYC identity verification",
      "Approved account request by Finova staff or admin",
    ],
  },
  business: {
    slug: "business",
    apiType: "Business",
    category: "Business Banking",
    name: "Business Account",
    tagline: "An account option for managing business-related financial activities.",
    description:
      "Separate operational funds from personal finances with higher transfer ceilings, clear audit trails, and dedicated deposit, withdrawal, and loan workflows.",
    minBalanceText: "৳5,000 minimum balance",
    dailyTransferLimitText: "৳500,000 daily transfer limit",
    maxTransactionText: "৳250,000 per single transfer",
    bestFor: [
      "Managing supplier payouts and business inflows cleanly",
      "Higher single-transaction and daily transfer thresholds",
      "Audit-ready transaction statements and business loan tracking",
    ],
    eligibility: [
      "Verified Finova customer profile with occupation details",
      "Completed KYC document submission and staff approval",
      "Active Business account approval",
    ],
  },
};