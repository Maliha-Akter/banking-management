import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { authClient } from "@/app/lib/auth-client";
import {
  API_BASE_URL,
  DepositWithdrawRequest,
  finovaApi,
  PaginationState,
  TransactionRecord,
  TransferReceipt,
} from "@/store/api/finovaApi";

export interface TransactionFilters {
  search: string;
  type: string;
  status: string;
  startDate: string;
  endDate: string;
  page: number;
}

interface TransactionsState {
  transactions: TransactionRecord[];
  pagination: PaginationState;
  requests: DepositWithdrawRequest[];
  filters: TransactionFilters;
  lastTransferReceipt: TransferReceipt | null;
  loading: boolean;
  error: string | null;
}

const initialFilters: TransactionFilters = {
  search: "",
  type: "all",
  status: "all",
  startDate: "",
  endDate: "",
  page: 1,
};

const initialState: TransactionsState = {
  transactions: [],
  pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
  requests: [],
  filters: initialFilters,
  lastTransferReceipt: null,
  loading: false,
  error: null,
};

export const submitTransferThunk = createAsyncThunk<
  TransferReceipt,
  {
    senderAccountId: string;
    recipientAccountNumber: string;
    amount: number;
    description: string;
    transactionPin: string;
    idempotencyKey: string;
  },
  { rejectValue: string }
>("transactions/submitTransfer", async ({ idempotencyKey, ...payload }, { rejectWithValue }) => {
  try {
    const tokenRes = await authClient.token();
    const token = tokenRes?.data?.token;
    if (!token) return rejectWithValue("Missing authentication token.");

    const res = await fetch(`${API_BASE_URL}/api/transfers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return rejectWithValue(json.message || "Fund transfer failed.");
    }
    return json.data;
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : "Network error processing transfer."
    );
  }
});

const transactionsSlice = createSlice({
  name: "transactions",
  initialState,
  reducers: {
    setTransactionSearch(state, action: PayloadAction<string>) {
      state.filters.search = action.payload;
      state.filters.page = 1;
    },
    setTransactionType(state, action: PayloadAction<string>) {
      state.filters.type = action.payload;
      state.filters.page = 1;
    },
    setTransactionStatus(state, action: PayloadAction<string>) {
      state.filters.status = action.payload;
      state.filters.page = 1;
    },
    setTransactionStartDate(state, action: PayloadAction<string>) {
      state.filters.startDate = action.payload;
      state.filters.page = 1;
    },
    setTransactionEndDate(state, action: PayloadAction<string>) {
      state.filters.endDate = action.payload;
      state.filters.page = 1;
    },
    setTransactionPage(state, action: PayloadAction<number>) {
      state.filters.page = action.payload;
    },
    resetTransactionFilters(state) {
      state.filters = initialFilters;
    },
    clearLastTransferReceipt(state) {
      state.lastTransferReceipt = null;
    },
    clearTransactionsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(submitTransferThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitTransferThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.lastTransferReceipt = action.payload;
      })
      .addCase(submitTransferThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Fund transfer failed.";
      })
      .addMatcher(finovaApi.endpoints.getTransactions.matchPending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(finovaApi.endpoints.getTransactions.matchFulfilled, (state, action) => {
        state.loading = false;
        state.transactions = action.payload.data || [];
        state.pagination = action.payload.pagination || initialState.pagination;
      })
      .addMatcher(finovaApi.endpoints.getTransactions.matchRejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to load transactions.";
      })
      .addMatcher(finovaApi.endpoints.getRequests.matchFulfilled, (state, action) => {
        state.requests = action.payload.data || [];
      })
      .addMatcher(finovaApi.endpoints.submitTransfer.matchPending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(finovaApi.endpoints.submitTransfer.matchFulfilled, (state, action) => {
        state.loading = false;
        state.lastTransferReceipt = action.payload.data;
      })
      .addMatcher(finovaApi.endpoints.submitTransfer.matchRejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Fund transfer failed.";
      });
  },
});

export const {
  setTransactionSearch,
  setTransactionType,
  setTransactionStatus,
  setTransactionStartDate,
  setTransactionEndDate,
  setTransactionPage,
  resetTransactionFilters,
  clearLastTransferReceipt,
  clearTransactionsError,
} = transactionsSlice.actions;

export default transactionsSlice.reducer;