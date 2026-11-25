import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { authClient } from "@/app/lib/auth-client";
import {
  AccountRequestItem,
  API_BASE_URL,
  BankAccount,
  finovaApi,
} from "@/store/api/finovaApi";

interface AccountsState {
  accounts: BankAccount[];
  accountRequests: AccountRequestItem[];
  selectedAccountId: string;
  loading: boolean;
  error: string | null;
}

const initialState: AccountsState = {
  accounts: [],
  accountRequests: [],
  selectedAccountId: "all",
  loading: false,
  error: null,
};

export const fetchAccountsThunk = createAsyncThunk<
  BankAccount[],
  { status?: string } | void,
  { rejectValue: string }
>("accounts/fetchAccounts", async (params, { rejectWithValue }) => {
  try {
    const tokenRes = await authClient.token();
    const token = tokenRes?.data?.token;
    if (!token) return rejectWithValue("Missing authentication token.");

    const qs = params?.status ? `?status=${encodeURIComponent(params.status)}` : "";
    const res = await fetch(`${API_BASE_URL}/api/accounts${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return rejectWithValue(json.message || "Could not load bank accounts.");
    }
    return json.data || [];
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : "Network error loading accounts."
    );
  }
});

const accountsSlice = createSlice({
  name: "accounts",
  initialState,
  reducers: {
    setSelectedAccountId(state, action: PayloadAction<string>) {
      state.selectedAccountId = action.payload;
    },
    clearAccountsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccountsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccountsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.accounts = action.payload;
      })
      .addCase(fetchAccountsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load accounts.";
      })
      .addMatcher(finovaApi.endpoints.getAccounts.matchPending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(finovaApi.endpoints.getAccounts.matchFulfilled, (state, action) => {
        state.loading = false;
        state.accounts = action.payload.data || [];
      })
      .addMatcher(finovaApi.endpoints.getAccounts.matchRejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to fetch accounts.";
      })
      .addMatcher(finovaApi.endpoints.getAccountRequests.matchFulfilled, (state, action) => {
        state.accountRequests = action.payload.data || [];
      });
  },
});

export const { setSelectedAccountId, clearAccountsError } = accountsSlice.actions;
export default accountsSlice.reducer;