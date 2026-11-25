import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { finovaApi } from "@/store/api/finovaApi";
import authReducer from "@/store/features/auth/authSlice";
import accountsReducer from "@/store/features/accounts/accountsSlice";
import transactionsReducer from "@/store/features/transactions/transactionsSlice";
import loansReducer from "@/store/features/loans/loansSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    accounts: accountsReducer,
    transactions: transactionsReducer,
    loans: loansReducer,
    [finovaApi.reducerPath]: finovaApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(finovaApi.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;