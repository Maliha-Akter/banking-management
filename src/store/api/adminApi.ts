import { finovaApi } from "./finovaApi";

export interface AdminAnalyticsData {
  cards: {
    totalCustomers: number;
    totalAccounts: number;
    totalBankBalance: number;
    totalDeposits: number;
    totalWithdrawals: number;
    totalTransactions: number;
    pendingLoans: number;
    pendingRequests?: number;
    pendingVerifications?: number;
    flaggedTransactions: number;
  };
  charts: {
    monthlyActivity: {
      month: string;
      volume: number;
      deposits: number;
      withdrawals: number;
      count: number;
    }[];
    accountDistribution: {
      name: string;
      count: number;
      balance: number;
    }[];
    loanStatistics: {
      status: string;
      count: number;
    }[];
  };
}

export interface StaffDashboardData {
  pendingVerifications: number;
  pendingRequests: number;
  pendingAccountRequests: number;
  pendingLoans: number;
  transactionsToday: number;
  flaggedTransactions: number;
}

export interface AdminUserRecord {
  _id: string;
  name?: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  nationalId?: string;
  occupation?: string;
  role?: "admin" | "staff" | "customer" | "user";
  status?: "active" | "deactivated" | "blocked";
  kycVerified?: boolean;
  verificationStatus?: "incomplete" | "pending" | "verified" | "correction_required";
  verificationNote?: string;
  nidDocumentUrl?: string;
  supportingDocumentUrl?: string;
  createdAt?: string;
}

export interface BankAccountRecord {
  _id: string;
  userId: string;
  accountNumber: string;
  accountType: "Savings" | "Current" | "Business";
  balance: number;
  status: "Active" | "Frozen" | "Closed";
  dailyTransferLimit: number;
  maxSingleTransaction: number;
  minBalance: number;
  createdAt: string;
}

export interface AccountRequestRecord {
  _id: string;
  requestCode: string;
  userId: string;
  accountType: "Savings" | "Current" | "Business";
  purpose: string;
  status: "Pending" | "Approved" | "Rejected";
  reviewNote?: string;
  createdAccountNumber?: string;
  createdAt: string;
}

export interface DepositWithdrawRequestRecord {
  _id: string;
  requestCode?: string;
  userId: string;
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

export interface AdminTransactionRecord {
  _id: string;
  transactionId: string;
  userId: string;
  receiverUserId?: string;
  type: string;
  amount: number;
  fee: number;
  status: string;
  description: string;
  senderAccountNumber?: string;
  receiverAccountNumber?: string;
  isSuspicious: boolean;
  suspiciousReason?: string;
  createdAt: string;
}

export interface AdminLoanRecord {
  _id: string;
  userId: string;
  accountId: string;
  loanType: string;
  requestedAmount: number;
  approvedAmount?: number;
  durationMonths: number;
  interestRate: number;
  monthlyIncome: number;
  employmentStatus: string;
  description?: string;
  status: "Pending" | "Under Review" | "Approved" | "Rejected" | "Active" | "Completed";
  remainingBalance?: number;
  monthlyInstallment?: number;
  staffNotes?: { staffId: string; note: string; createdAt: string }[];
  repaymentSchedule?: {
    installmentNumber: number;
    dueDate: string;
    amount: number;
    paidAmount?: number;
    status: "Pending" | "Paid";
    paidAt?: string;
  }[];
  createdAt: string;
}

export interface BankSettingsRecord {
  _id?: string;
  defaultDailyTransferLimit: number;
  defaultMaxSingleTransaction: number;
  defaultMinBalance: number;
  largeTransactionAlertThreshold: number;
  transferFeePercent: number;
  updatedAt?: string;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== "all" && v !== false) {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const adminApi = finovaApi.injectEndpoints({
  overrideExisting: false,
  endpoints: (builder) => ({
    getAdminDashboard: builder.query<AdminAnalyticsData, void>({
      query: () => "/api/dashboard/admin",
      transformResponse: (res: { data: AdminAnalyticsData }) => res.data,
      providesTags: ["AdminDashboard"],
    }),

    getStaffDashboard: builder.query<StaffDashboardData, void>({
      query: () => "/api/dashboard/staff",
      transformResponse: (res: { data: StaffDashboardData }) => res.data,
      providesTags: ["StaffDashboard"],
    }),

    getAdminUsers: builder.query<
      AdminUserRecord[],
      { search?: string; verificationStatus?: string } | void
    >({
      query: (params) =>
        `/api/admin/users${buildQuery({
          search: params?.search?.trim(),
          verificationStatus: params?.verificationStatus,
        })}`,
      transformResponse: (res: { data?: AdminUserRecord[] }) => res.data || [],
      providesTags: ["AdminUsers"],
    }),

    getAdminUserDetail: builder.query<
      {
        user: AdminUserRecord;
        customerProfile: Record<string, unknown> | null;
        accounts: BankAccountRecord[];
        recentTransactions: AdminTransactionRecord[];
      },
      string
    >({
      query: (id) => `/api/admin/users/${encodeURIComponent(id)}`,
      transformResponse: (res: {
        data: {
          user: AdminUserRecord;
          customerProfile: Record<string, unknown> | null;
          accounts: BankAccountRecord[];
          recentTransactions: AdminTransactionRecord[];
        };
      }) => res.data,
      providesTags: ["AdminUsers", "Accounts"],
    }),

    registerWalkInCustomer: builder.mutation<
      { success: boolean; message: string; data?: AdminUserRecord; temporaryPassword?: string },
      {
        name: string;
        email: string;
        password?: string;
        phone?: string;
        address?: string;
        nationalId?: string;
      }
    >({
      query: (body) => ({
        url: "/api/staff/customers",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminUsers", "StaffDashboard", "AdminDashboard"],
    }),

    updateUserStatus: builder.mutation<
      { success: boolean; message: string },
      {
        userId: string;
        status?: "active" | "deactivated" | "blocked";
        role?: "admin" | "staff" | "customer";
        verificationStatus?: "incomplete" | "pending" | "verified" | "correction_required";
        verificationNote?: string;
        kycVerified?: boolean;
      }
    >({
      query: ({ userId, ...body }) => ({
        url: `/api/admin/users/${encodeURIComponent(userId)}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["AdminUsers", "StaffDashboard", "AdminDashboard"],
    }),

    getAdminAccounts: builder.query<
      BankAccountRecord[],
      { search?: string; status?: string; accountType?: string; userId?: string } | void
    >({
      query: (params) =>
        `/api/accounts${buildQuery({
          search: params?.search?.trim(),
          status: params?.status,
          accountType: params?.accountType,
          userId: params?.userId,
        })}`,
      transformResponse: (res: { data?: BankAccountRecord[] }) => res.data || [],
      providesTags: ["Accounts"],
    }),

    createBankAccount: builder.mutation<
      { success: boolean; message: string; data?: BankAccountRecord },
      {
        userId: string;
        accountType: "Savings" | "Current" | "Business";
        initialDeposit?: number;
      }
    >({
      query: (body) => ({
        url: "/api/accounts",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "Accounts",
        "AdminUsers",
        "Transactions",
        "AdminDashboard",
        "StaffDashboard",
        "CustomerDashboard",
      ],
    }),

    updateBankAccount: builder.mutation<
      { success: boolean; message: string },
      {
        accountId: string;
        status?: "Active" | "Frozen" | "Closed";
        accountType?: "Savings" | "Current" | "Business";
        dailyTransferLimit?: number;
        maxSingleTransaction?: number;
        minBalance?: number;
      }
    >({
      query: ({ accountId, ...body }) => ({
        url: `/api/accounts/${encodeURIComponent(accountId)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Accounts", "AdminUsers", "AdminDashboard", "CustomerDashboard"],
    }),

    getAdminAccountRequests: builder.query<
      AccountRequestRecord[],
      { status?: string } | void
    >({
      query: (params) =>
        `/api/account-requests${buildQuery({ status: params?.status })}`,
      transformResponse: (res: { data?: AccountRequestRecord[] }) => res.data || [],
      providesTags: ["AccountRequests"],
    }),

    reviewAccountRequest: builder.mutation<
      { success: boolean; message: string },
      { requestId: string; decision: "Approved" | "Rejected"; reviewNote?: string }
    >({
      query: ({ requestId, ...body }) => ({
        url: `/api/account-requests/${encodeURIComponent(requestId)}/review`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "AccountRequests",
        "Accounts",
        "StaffDashboard",
        "AdminDashboard",
        "CustomerDashboard",
      ],
    }),

    getAdminRequests: builder.query<
      DepositWithdrawRequestRecord[],
      { status?: string; type?: string } | void
    >({
      query: (params) =>
        `/api/requests${buildQuery({ status: params?.status, type: params?.type })}`,
      transformResponse: (res: { data?: DepositWithdrawRequestRecord[] }) =>
        res.data || [],
      providesTags: ["Requests"],
    }),

    staffReviewRequest: builder.mutation<
      { success: boolean; message: string },
      { requestId: string; staffNote?: string; forwardToAdmin?: boolean }
    >({
      query: ({ requestId, ...body }) => ({
        url: `/api/requests/${encodeURIComponent(requestId)}/staff-review`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Requests", "StaffDashboard", "AdminDashboard", "CustomerDashboard"],
    }),

    reviewRequest: builder.mutation<
      { success: boolean; message: string },
      {
        requestId: string;
        decision: "Under Review" | "Approved" | "Rejected";
        reviewNote?: string;
      }
    >({
      query: ({ requestId, ...body }) => ({
        url: `/api/requests/${encodeURIComponent(requestId)}/review`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "Requests",
        "Accounts",
        "Transactions",
        "StaffDashboard",
        "AdminDashboard",
        "CustomerDashboard",
      ],
    }),

    getAdminTransactions: builder.query<
      {
        data: AdminTransactionRecord[];
        pagination: { currentPage: number; totalPages: number; totalItems: number };
      },
      {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        status?: string;
        startDate?: string;
        endDate?: string;
        isSuspicious?: boolean;
        userId?: string;
      } | void
    >({
      query: (params) =>
        `/api/transactions${buildQuery({
          page: params?.page || 1,
          limit: params?.limit || 12,
          search: params?.search?.trim(),
          type: params?.type,
          status: params?.status,
          startDate: params?.startDate,
          endDate: params?.endDate,
          isSuspicious: params?.isSuspicious,
          userId: params?.userId,
        })}`,
      transformResponse: (res: {
        data?: AdminTransactionRecord[];
        pagination?: { currentPage: number; totalPages: number; totalItems: number };
      }) => ({
        data: res.data || [],
        pagination: res.pagination || { currentPage: 1, totalPages: 1, totalItems: 0 },
      }),
      providesTags: ["Transactions"],
    }),

    flagTransaction: builder.mutation<
      { success: boolean; message: string },
      { transactionId: string; isSuspicious: boolean; suspiciousReason?: string }
    >({
      query: ({ transactionId, ...body }) => ({
        url: `/api/transactions/${encodeURIComponent(transactionId)}/flag`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Transactions", "StaffDashboard", "AdminDashboard"],
    }),

    getAdminLoans: builder.query<AdminLoanRecord[], { status?: string } | void>({
      query: (params) => `/api/loans${buildQuery({ status: params?.status })}`,
      transformResponse: (res: { data?: AdminLoanRecord[] }) => res.data || [],
      providesTags: ["Loans"],
    }),

    staffReviewLoan: builder.mutation<
      { success: boolean; message: string },
      { loanId: string; note?: string; forwardToAdmin?: boolean }
    >({
      query: ({ loanId, ...body }) => ({
        url: `/api/loans/${encodeURIComponent(loanId)}/staff-review`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Loans", "StaffDashboard", "AdminDashboard"],
    }),

    decideLoan: builder.mutation<
      { success: boolean; message: string },
      { loanId: string; decision: "Approved" | "Rejected"; approvedAmount?: number }
    >({
      query: ({ loanId, ...body }) => ({
        url: `/api/loans/${encodeURIComponent(loanId)}/decision`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "Loans",
        "Accounts",
        "Transactions",
        "StaffDashboard",
        "AdminDashboard",
        "CustomerDashboard",
      ],
    }),

    getAdminSettings: builder.query<BankSettingsRecord, void>({
      query: () => "/api/admin/settings",
      transformResponse: (res: { data: BankSettingsRecord }) => res.data,
      providesTags: ["AdminSettings"],
    }),

    updateAdminSettings: builder.mutation<
      { success: boolean; message: string },
      BankSettingsRecord & { applyToExistingAccounts?: boolean }
    >({
      query: (body) => ({
        url: "/api/admin/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSettings", "Accounts"],
    }),
  }),
});

export const {
  useGetAdminDashboardQuery,
  useGetStaffDashboardQuery,
  useGetAdminUsersQuery,
  useGetAdminUserDetailQuery,
  useRegisterWalkInCustomerMutation,
  useUpdateUserStatusMutation,
  useGetAdminAccountsQuery,
  useCreateBankAccountMutation,
  useUpdateBankAccountMutation,
  useGetAdminAccountRequestsQuery,
  useReviewAccountRequestMutation,
  useGetAdminRequestsQuery,
  useStaffReviewRequestMutation,
  useReviewRequestMutation,
  useGetAdminTransactionsQuery,
  useFlagTransactionMutation,
  useGetAdminLoansQuery,
  useStaffReviewLoanMutation,
  useDecideLoanMutation,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} = adminApi;