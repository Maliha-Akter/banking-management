import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { authClient } from "@/app/lib/auth-client";
import { API_BASE_URL, finovaApi, LoanRecord } from "@/store/api/finovaApi";

interface LoansState {
  loans: LoanRecord[];
  selectedLoanId: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: LoansState = {
  loans: [],
  selectedLoanId: null,
  loading: false,
  error: null,
};

export const fetchLoansThunk = createAsyncThunk<
  LoanRecord[],
  void,
  { rejectValue: string }
>("loans/fetchLoans", async (_, { rejectWithValue }) => {
  try {
    const tokenRes = await authClient.token();
    const token = tokenRes?.data?.token;
    if (!token) return rejectWithValue("Missing authentication token.");

    const res = await fetch(`${API_BASE_URL}/api/loans`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return rejectWithValue(json.message || "Failed to load loans.");
    }
    return json.data || [];
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : "Network error loading loans."
    );
  }
});

const loansSlice = createSlice({
  name: "loans",
  initialState,
  reducers: {
    setSelectedLoanId(state, action: PayloadAction<string | null>) {
      state.selectedLoanId = action.payload;
    },
    clearLoansError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLoansThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLoansThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.loans = action.payload;
      })
      .addCase(fetchLoansThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch loans.";
      })
      .addMatcher(finovaApi.endpoints.getLoans.matchPending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(finovaApi.endpoints.getLoans.matchFulfilled, (state, action) => {
        state.loading = false;
        state.loans = action.payload.data || [];
      })
      .addMatcher(finovaApi.endpoints.getLoans.matchRejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to fetch loans.";
      });
  },
});

export const { setSelectedLoanId, clearLoansError } = loansSlice.actions;
export default loansSlice.reducer;