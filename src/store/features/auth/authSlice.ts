import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { authClient } from "@/app/lib/auth-client";
import {
  API_BASE_URL,
  CustomerProfileDoc,
  finovaApi,
  UserProfile,
  VerificationStatus,
} from "@/store/api/finovaApi";

interface AuthState {
  user: UserProfile | null;
  customerProfile: CustomerProfileDoc | null;
  verificationStatus: VerificationStatus;
  hasTransactionPin: boolean;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  customerProfile: null,
  verificationStatus: "incomplete",
  hasTransactionPin: false,
  isAuthenticated: false,
  loading: false,
  error: null,
};

export const fetchAuthProfile = createAsyncThunk<
  { user: UserProfile; customerProfile: CustomerProfileDoc | null },
  void,
  { rejectValue: string }
>("auth/fetchAuthProfile", async (_, { rejectWithValue }) => {
  try {
    const tokenRes = await authClient.token();
    const token = tokenRes?.data?.token;
    if (!token) return rejectWithValue("Session token unavailable.");

    const res = await fetch(`${API_BASE_URL}/api/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return rejectWithValue(json.message || "Failed to load profile.");
    }
    return { user: json.user, customerProfile: json.customerProfile || null };
  } catch (err) {
    return rejectWithValue(
      err instanceof Error ? err.message : "Network error loading profile."
    );
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    setPinConfigured(state, action: PayloadAction<boolean>) {
      state.hasTransactionPin = action.payload;
      if (state.user) state.user.hasTransactionPin = action.payload;
    },
    resetAuthState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuthProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAuthProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.customerProfile = action.payload.customerProfile;
        state.verificationStatus =
          action.payload.user.verificationStatus || "incomplete";
        state.hasTransactionPin = Boolean(action.payload.user.hasTransactionPin);
        state.isAuthenticated = true;
      })
      .addCase(fetchAuthProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Authentication failed.";
      })
      .addMatcher(finovaApi.endpoints.getUserProfile.matchPending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher(finovaApi.endpoints.getUserProfile.matchFulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.customerProfile = action.payload.customerProfile;
        state.verificationStatus =
          action.payload.user.verificationStatus || "incomplete";
        state.hasTransactionPin = Boolean(action.payload.user.hasTransactionPin);
        state.isAuthenticated = true;
      })
      .addMatcher(finovaApi.endpoints.getUserProfile.matchRejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed to load user profile.";
      })
      .addMatcher(finovaApi.endpoints.updateTransactionPin.matchFulfilled, (state) => {
        state.hasTransactionPin = true;
        if (state.user) state.user.hasTransactionPin = true;
      });
  },
});

export const { clearAuthError, setPinConfigured, resetAuthState } = authSlice.actions;
export default authSlice.reducer;