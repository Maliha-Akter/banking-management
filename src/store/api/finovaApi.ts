import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { authClient } from "@/app/lib/auth-client";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type VerificationStatus =
  | "incomplete"
  | "pending"
  | "verified"
  | "correction_required";

export interface UserProfile {
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  city?: string;
  nationalId?: string;
  occupation?: string;
  employmentStatus?: string;
  monthlyIncome?: number;
  image?: string;
  nidDocumentUrl?: string;
  nidDocumentName?: string;
  supportingDocumentUrl?: string;
  supportingDocumentName?: string;
  verificationNote?: string;
  role: "admin" | "staff" | "customer";
  status?: "active" | "deactivated" | "blocked";
  verificationStatus: VerificationStatus;
  kycVerified: boolean;
  hasTransactionPin: boolean;
  twoFactorEnabled?: boolean;
}

export interface CustomerProfileDoc {
  _id?: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  nationalId: string;
  occupation: string;
  employmentStatus?: string;
  monthlyIncome?: number;
  profilePhotoUrl?: string;
  nidDocumentUrl: string;
  nidDocumentName?: string;
  supportingDocumentUrl?: string;
  supportingDocumentName?: string;
  verificationStatus: VerificationStatus;
  verificationNote?: string;
}

export interface BankAccount {
  _id: string;
  userId?: string;
  accountNumber: string;
  accountType: "Savings" | "Current" | "Business";
  balance: number;
  status: "Active" | "Frozen" | "Closed";
  dailyTransferLimit: number;
  maxSingleTransaction: number;
  minBalance: number;
  createdAt: string;
}

export interface AccountRequestItem {
  _id: string;
  requestCode: string;
  userId?: string;
  accountType: "Savings" | "Current" | "Business";
  purpose: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewNote?: string;
  createdAccountNumber?: string;
  createdAt: string;
}

export interface TransactionRecord {
  _id: string;
  transactionId: string;
  userId?: string;
  receiverUserId?: string;
  senderAccountId?: string;
  senderAccountNumber?: string;
  receiverAccountId?: string;
  receiverAccountNumber?: string;
  type:
    | "Deposit"
    | "Withdrawal"
    | "Fund Transfer"
    | "Loan Disbursement"
    | "Loan Repayment";
  direction?: "credit" | "debit" | "self";
  amount: number;
  fee: number;
  status: "Pending" | "Completed" | "Failed" | "Reversed";
  description?: string;
  isSuspicious?: boolean;
  suspiciousReason?: string;
  createdAt: string;
}

export interface DepositWithdrawRequest {
  _id: string;
  requestCode?: string;
  userId?: string;
  accountId: string;
  accountNumber: string;
  type: "Deposit" | "Withdrawal";
  amount: number;
  description: string;
  status: "Pending" | "Under Review" | "Approved" | "Rejected";
  staffNote?: string;
  reviewNote?: string;
  createdAt: string;
}

export interface LoanInstallment {
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidAmount?: number;
  status: "Pending" | "Paid";
  paidAt?: string;
}

export interface LoanRecord {
  _id: string;
  userId?: string;
  accountId: string;
  loanType: "Personal" | "Home" | "Auto" | "Business" | "Education";
  requestedAmount: number;
  approvedAmount?: number;
  interestRate: number;
  durationMonths: number;
  monthlyIncome: number;
  employmentStatus: string;
  description?: string;
  status:
    | "Pending"
    | "Under Review"
    | "Approved"
    | "Rejected"
    | "Active"
    | "Completed";
  remainingBalance: number;
  monthlyInstallment: number;
  repaymentSchedule: LoanInstallment[];
  createdAt: string;
}

export interface TransferReceipt {
  transactionId: string;
  amount: number;
  fee: number;
  senderName?: string;
  receiverName?: string;
  senderBalanceAfter?: number;
  receiverAccountNumber: string;
  senderAccountNumber: string;
  description: string;
  status?: string;
  createdAt: string;
}

export interface CustomerDashboardData {
  profile?: {
    kycVerified: boolean;
    verificationStatus: VerificationStatus;
    verificationNote?: string;
  };
  cards: {
    totalBalance: number;
    totalDeposits: number;
    totalWithdrawals: number;
    activeLoansCount: number;
    totalAccounts: number;
  };
  accounts: BankAccount[];
  charts: {
    monthlyCashflow: {
      month: string;
      deposits: number;
      spending: number;
    }[];
    transactionDistribution: {
      name: string;
      count: number;
      value: number;
    }[];
  };
  recentTransactions: TransactionRecord[];
}

export interface PaginationState {
  currentPage: number;
  totalPages: number;
  totalItems: number;
}

export const finovaApi = createApi({
  reducerPath: "finovaApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: async (headers) => {
      try {
        const tokenRes = await authClient.token();
        const token = tokenRes?.data?.token;
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
      } catch {
        // Unauthenticated requests proceed without token
      }
      return headers;
    },
  }),
  tagTypes: [
    "Profile",
    "Accounts",
    "AccountRequests",
    "Transactions",
    "Requests",
    "Loans",
    "CustomerDashboard",
    "StaffDashboard",
    "AdminDashboard",
    "AdminUsers",
    "AdminSettings",
    "Notifications",
  ],
  endpoints: (builder) => ({
    getUserProfile: builder.query<
      {
        success: boolean;
        user: UserProfile;
        customerProfile: CustomerProfileDoc | null;
      },
      void
    >({
      query: () => "/api/user/profile",
      providesTags: ["Profile"],
    }),
    updateUserProfile: builder.mutation<
      { success: boolean; verificationStatus: VerificationStatus; message: string },
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/api/user/profile",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Profile", "CustomerDashboard", "AdminUsers", "StaffDashboard"],
    }),
    updateTransactionPin: builder.mutation<
      { success: boolean; message: string },
      { currentPin?: string; newPin: string }
    >({
      query: (body) => ({
        url: "/api/user/transaction-pin",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Profile"],
    }),
    toggleTwoFactor: builder.mutation<
      { success: boolean; twoFactorEnabled: boolean; message: string },
      { enabled: boolean; transactionPin: string }
    >({
      query: (body) => ({
        url: "/api/user/2fa",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Profile", "Notifications"],
    }),
    sendTwoFactorCode: builder.mutation<
      {
        success: boolean;
        message: string;
        expiresInSeconds: number;
        demoOtp?: string;
      },
      { purpose?: string } | void
    >({
      query: (body) => ({
        url: "/api/user/2fa/send-code",
        method: "POST",
        body: body || {},
      }),
      invalidatesTags: ["Notifications"],
    }),
    getCustomerDashboard: builder.query<
      { success: boolean; data: CustomerDashboardData },
      void
    >({
      query: () => "/api/dashboard/customer",
      providesTags: ["CustomerDashboard", "Accounts", "Transactions", "Loans", "Profile"],
    }),
    getAccounts: builder.query<
      { success: boolean; count: number; data: BankAccount[] },
      { status?: string; search?: string; accountType?: string; userId?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.status) qs.set("status", params.status);
        if (params?.search) qs.set("search", params.search);
        if (params?.accountType) qs.set("accountType", params.accountType);
        if (params?.userId) qs.set("userId", params.userId);
        const queryStr = qs.toString();
        return `/api/accounts${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["Accounts"],
    }),
    getAccountRequests: builder.query<
      { success: boolean; count: number; data: AccountRequestItem[] },
      { status?: string } | void
    >({
      query: (params) =>
        params?.status
          ? `/api/account-requests?status=${params.status}`
          : "/api/account-requests",
      providesTags: ["AccountRequests"],
    }),
    submitAccountRequest: builder.mutation<
      { success: boolean; message: string; data: AccountRequestItem },
      { accountType: "Savings" | "Current" | "Business"; purpose: string }
    >({
      query: (body) => ({
        url: "/api/account-requests",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AccountRequests", "StaffDashboard", "AdminDashboard"],
    }),
    getTransactions: builder.query<
      { success: boolean; data: TransactionRecord[]; pagination: PaginationState },
      {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        status?: string;
        accountId?: string;
        userId?: string;
        startDate?: string;
        endDate?: string;
        isSuspicious?: boolean;
      } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.page) qs.set("page", String(params.page));
        if (params?.limit) qs.set("limit", String(params.limit));
        if (params?.search) qs.set("search", params.search);
        if (params?.type && params.type !== "all") qs.set("type", params.type);
        if (params?.status && params.status !== "all") qs.set("status", params.status);
        if (params?.accountId) qs.set("accountId", params.accountId);
        if (params?.userId) qs.set("userId", params.userId);
        if (params?.startDate) qs.set("startDate", params.startDate);
        if (params?.endDate) qs.set("endDate", params.endDate);
        if (params?.isSuspicious) qs.set("isSuspicious", "true");
        const queryStr = qs.toString();
        return `/api/transactions${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["Transactions"],
    }),
    submitTransfer: builder.mutation<
      { success: boolean; message: string; data: TransferReceipt },
      {
        senderAccountId: string;
        recipientAccountNumber: string;
        amount: number;
        description: string;
        transactionPin: string;
        twoFactorCode?: string;
        idempotencyKey: string;
      }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/api/transfers",
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body,
      }),
      invalidatesTags: [
        "Accounts",
        "Transactions",
        "CustomerDashboard",
        "StaffDashboard",
        "AdminDashboard",
        "Notifications",
      ],
    }),
    getRequests: builder.query<
      { success: boolean; count: number; data: DepositWithdrawRequest[] },
      { type?: "Deposit" | "Withdrawal"; status?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.type) qs.set("type", params.type);
        if (params?.status) qs.set("status", params.status);
        const queryStr = qs.toString();
        return `/api/requests${queryStr ? `?${queryStr}` : ""}`;
      },
      providesTags: ["Requests"],
    }),
    submitRequest: builder.mutation<
      { success: boolean; message: string; data: DepositWithdrawRequest },
      {
        accountId: string;
        type: "Deposit" | "Withdrawal";
        amount: number;
        description: string;
        twoFactorCode?: string;
        idempotencyKey: string;
      }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/api/requests",
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body,
      }),
      invalidatesTags: ["Requests", "StaffDashboard", "AdminDashboard"],
    }),
    getLoans: builder.query<
      { success: boolean; count: number; data: LoanRecord[] },
      { status?: string } | void
    >({
      query: (params) =>
        params?.status ? `/api/loans?status=${params.status}` : "/api/loans",
      providesTags: ["Loans"],
    }),
    applyLoan: builder.mutation<
      { success: boolean; message: string; data: LoanRecord },
      {
        accountId: string;
        loanType: LoanRecord["loanType"];
        requestedAmount: number;
        durationMonths: number;
        monthlyIncome: number;
        employmentStatus: string;
        description: string;
      }
    >({
      query: (body) => ({
        url: "/api/loans",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Loans", "StaffDashboard", "AdminDashboard"],
    }),
    repayLoan: builder.mutation<
      { success: boolean; message: string },
      {
        loanId: string;
        amount: number;
        transactionPin?: string;
        twoFactorCode?: string;
        idempotencyKey: string;
      }
    >({
      query: ({ loanId, idempotencyKey, ...body }) => ({
        url: `/api/loans/${loanId}/repay`,
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body,
      }),
      invalidatesTags: [
        "Loans",
        "Accounts",
        "Transactions",
        "CustomerDashboard",
        "AdminDashboard",
        "Notifications",
      ],
    }),
  }),
});

export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUpdateTransactionPinMutation,
  useToggleTwoFactorMutation,
  useSendTwoFactorCodeMutation,
  useGetCustomerDashboardQuery,
  useGetAccountsQuery,
  useGetAccountRequestsQuery,
  useSubmitAccountRequestMutation,
  useGetTransactionsQuery,
  useLazyGetTransactionsQuery,
  useSubmitTransferMutation,
  useGetRequestsQuery,
  useSubmitRequestMutation,
  useGetLoansQuery,
  useApplyLoanMutation,
  useRepayLoanMutation,
} = finovaApi;