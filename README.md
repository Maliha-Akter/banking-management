# Finova — Digital Banking Management System

A full-stack, role-based Digital Banking Management System simulating real-world retail banking operations across **Customer**, **Bank Staff**, and **Admin** portals. Built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **HeroUI v3**, **Redux Toolkit & RTK Query**, **Better-Auth**, **Recharts**, **jsPDF**, and an **Express + MongoDB** transactional backend.

---

## 1. Project Overview

Finova provides an end-to-end banking workflow:
1. **Customer Onboarding & KYC**: Registration, multi-field profile completion, NID/supporting document upload, and Staff KYC review (`incomplete` → `pending` → `verified` or `correction_required`).
2. **Account Lifecycle**: Staff/Admin-approved Savings, Current, and Business accounts with system-generated 12-digit `901...` account numbers, configurable limits, and Freeze/Close/Unfreeze controls.
3. **Atomic Financial Operations**: Fund transfers (same-bank account-to-account with fee & daily limit enforcement), deposit/withdrawal request approval queues, Transaction PIN verification, and Two-Factor Authentication (2FA) OTP verification.
4. **Loan Origination & Amortization**: Loan application, Staff underwriting notes & forwarding, Admin approval & disbursement into the customer's bank account, generated monthly EMI repayment schedules, and one-click/partial installment repayments.
5. **Audit, Fraud Detection & Reporting**: Automated rule-based suspicious transaction flagging, multi-role Recharts analytics, CSV exports, and client-side PDF Transaction Receipts, Transfer Receipts, and Account Statements.

---

## 2. Features Breakdown

### Customer Portal (`/dashboard/customer/*`)
- **Overview Dashboard**: Multi-account switcher (Redux slice), KPI cards, Monthly Spending Area Chart, Monthly Deposit Bar Chart, Transaction Distribution Donut Chart, and KYC status banners.
- **Profile, KYC & Security**: Personal/employment profile submission, document uploads, 4–6 digit Transaction PIN setup/update, and **2FA Toggle**.
- **Accounts & Statements**: View Savings/Current/Business accounts, apply for new accounts, and export **PDF Account Statements** or **CSV**.
- **Fund Transfers**: Same-bank transfers with recipient validation, fee calculation, daily/single-tx limit enforcement, Transaction PIN + **2FA OTP** verification, idempotency protection, and **PDF Transfer Receipt** download.
- **Deposits & Withdrawals**: Submit deposit/withdrawal requests (withdrawals protected by Transaction PIN + **2FA OTP**), track review status, and receive real-time notifications.
- **Transactions**: Searchable, filterable ledger with **PDF Transaction Receipt** downloads per entry.
- **Loans**: Apply for Personal/Home/Auto/Business/Education loans, track EMI schedules, and repay installments with PIN + **2FA OTP**.

### Bank Staff Portal (`/dashboard/staff/*`)
- Walk-in customer registration (creates Better-Auth user + credential account + customer profile).
- KYC verification queue (Approve or request corrections with notes).
- Customer Bank Account creation (`POST /api/accounts`) and Account Request approval.
- Deposit/Withdrawal request review (`Under Review` forwarding to Admin) and Loan application review notes.
- Transaction monitoring and suspicious activity flagging/unflagging.

### Admin Portal (`/dashboard/admin/*`)
- Executive analytics dashboard with Recharts (monthly activity volume, account distribution, loan pipeline).
- Full Customer management (`active` / `deactivated` / `blocked` + role assignment).
- Bank Account management (Freeze / Unfreeze / Close + per-account daily limit, single-tx limit, and minimum balance overrides).
- Final approval/rejection of Deposit/Withdrawal requests and Loan applications (with automatic disbursement + amortized repayment schedule generation).
- Suspicious transaction oversight and global Bank Settings (`transferFeePercent`, `largeTransactionAlertThreshold`, default limits).

### Bonus Capabilities Implemented
- **PDF Receipts & Statements**: Pure client-side generation using `jspdf` for Transaction Receipts, Transfer Receipts, and Account Statements (`src/lib/pdfExport.ts`).
- **Two-Factor Authentication (2FA)**: PIN-protected 2FA toggle (`PUT /api/user/2fa`), 6-digit scrypt-hashed single-use OTP challenges (`POST /api/user/2fa/send-code`), and enforcement on transfers, withdrawals, and loan repayments.
- **Dark Mode**: Class-based Tailwind v4 `@custom-variant dark` theming with `localStorage` persistence, `ThemeToggleButton` in public and dashboard shells, and dark-adapted Recharts palettes.
- **Additional Enhancements**: Real-time notifications (`/api/notifications`), suspicious transaction rule engine, multi-account switcher, and CSV exports.

---

## 3. Roles & Permissions Matrix

| Capability | Customer | Bank Staff | Admin |
| :--- | :---: | :---: | :---: |
| Complete KYC & manage own Profile / PIN / 2FA | ✅ | ✅ | ✅ |
| Register walk-in customers & verify KYC | ❌ | ✅ | ✅ |
| Activate / Deactivate / Block user & assign roles | ❌ | ❌ | ✅ |
| Apply for bank account | ✅ | ❌ | ❌ |
| Create bank account / approve account requests | ❌ | ✅ | ✅ |
| Freeze / Close accounts & edit account limits | ❌ | ❌ | ✅ |
| Fund transfer, deposit/withdraw request, loan apply & repay | ✅ (own) | ❌ | ❌ |
| Review & forward Deposit/Withdraw & Loan requests | ❌ | ✅ | ✅ |
| Final Approve / Reject Deposit, Withdraw & Loan disbursement | ❌ | ❌ | ✅ |
| Flag / Unflag suspicious transactions | ❌ | ✅ | ✅ |
| Configure global bank limits & transfer fee % | ❌ | ❌ | ✅ |

---

## 4. Redux Toolkit Architecture

State is managed in `src/store/index.ts` with typed hooks (`useAppDispatch`, `useAppSelector` in `src/store/hooks.ts`) and 4 domain slices:
- **`authSlice`** (`src/store/features/auth/authSlice.ts`): Caches active session role/status metadata for UI coordination.
- **`accountsSlice`** (`src/store/features/accounts/accountsSlice.ts`): Stores `selectedAccountId` (`"all"` or specific account `_id`) for the Multi-Account Dashboard Switcher and account filter state.
- **`transactionsSlice`** (`src/store/features/transactions/transactionsSlice.ts`): Holds transaction search, type/status filter criteria, and active receipt selection state.
- **`loansSlice`** (`src/store/features/loans/loansSlice.ts`): Tracks loan modal/filter UI state across customer and review workflows.

---

## 5. RTK Query Implementation

- **Base API (`src/store/api/finovaApi.ts`)**: Configured with `fetchBaseQuery`, `credentials: "include"`, automatic Better-Auth Bearer JWT retrieval via `authClient.token()`, and tag types (`Profile`, `Accounts`, `AccountRequests`, `Requests`, `Transactions`, `Loans`, `Notifications`, `CustomerDashboard`, `AdminDashboard`, `StaffDashboard`, `AdminUsers`, `Settings`).
- **Injected Admin/Staff API (`src/store/api/adminApi.ts`)**: Code-splits Staff and Admin queries/mutations via `finovaApi.injectEndpoints()`.
- **Idempotency**: Transfers and deposit/withdrawal submissions attach unique `Idempotency-Key` headers (backed by `idempotencyKey` lookup in MongoDB) to prevent duplicate debits on retries or double-clicks.

---

## 6. Authentication Strategy

1. **Session & Identity (Better-Auth)**: Next.js `/api/auth/[...all]` manages email/password authentication, cookie sessions, and exposes an asymmetric JWKS endpoint (`/api/auth/jwks`) via the Better-Auth `jwt()` plugin.
2. **Backend Verification (`verifyToken` in Express)**: Extracts Bearer JWTs from `Authorization` headers and verifies signatures remotely against Better-Auth's JWKS using `jose` (`createRemoteJWKSet` + `jwtVerify`), hydrating the latest `role` and `status` directly from MongoDB `user` on every request.
3. **Authorization Guards**:
   - **Backend**: `requireRole('admin' | 'staff' | 'customer')` blocks unauthorized roles (`403`) and blocked/deactivated accounts (`403`).
   - **Frontend**: `src/app/(dashboardLayout)/dashboard/layout.tsx` enforces authentication (`401` redirect to `/auth/login?returnTo=...`), role matching (`/dashboard/customer`, `/dashboard/staff`, `/dashboard/admin`), and renders an inline 403 screen if access is denied.
   - **2FA Enforcement**: Sensitive mutations (`POST /api/transfers`, Withdrawal `POST /api/requests`, `POST /api/loans/:id/repay`) call `verifyTwoFactorIfEnabled()` when `user.twoFactorEnabled === true`.

---

## 7. Transaction Processing Logic

All balance-mutating workflows execute inside **MongoDB ACID multi-document transactions** (`client.startSession()` + `session.withTransaction()`):
1. **Validation**: Positive currency rounding (`roundCurrency`), `asString()` type checks, valid ObjectId verification, and status checks (`Active` accounts, `verified` KYC).
2. **PIN & 2FA Check**: Verifies the user's 4–6 digit Transaction PIN via `crypto.scryptSync` + `crypto.timingSafeEqual` and, if 2FA is enabled, validates and consumes the single-use 6-digit OTP challenge.
3. **Limits & Balance Rules**: Enforces per-account `maxSingleTransaction`, `dailyTransferLimit` (aggregating today's completed transfers), `minBalance` floor after `amount + fee`, and global `transferFeePercent`.
4. **Atomic Execution**: Debits sender and credits receiver conditionally (`$gte` balance filter inside the transaction), inserts immutable `transactions` ledger entries, records suspicious activity flags (`evaluateSuspiciousActivity`), and dispatches user notifications.

---

## 8. Database Structure (`finova_db`)

| Collection | Purpose |
| :--- | :--- |
| `user` | Better-Auth users extended with `role`, `status`, KYC status, `transactionPinHash`, `twoFactorEnabled`, `twoFactorChallenge`. |
| `customerProfiles` | Detailed KYC personal/employment fields, NID/supporting document URLs, and staff verification notes. |
| `bankAccounts` | 12-digit `accountNumber`, `accountType`, `balance`, `status`, and per-account limits (`dailyTransferLimit`, `maxSingleTransaction`, `minBalance`). |
| `accountRequests` | Customer applications for additional bank accounts (`Pending` / `Approved` / `Rejected`). |
| `transactions` | Immutable ledger (`transactionId`, `idempotencyKey`, `type`, `amount`, `fee`, `isSuspicious`, `suspiciousReason`). |
| `depositWithdrawRequests` | Approval workflow queue for customer deposits and withdrawals (`Pending` → `Under Review` → `Approved` / `Rejected`). |
| `loans` | Loan applications, approved principal, interest rate, `staffNotes`, and `repaymentSchedule[]` installments. |
| `notifications` | Per-user alert feed (`transfer`, `deposit`, `withdrawal`, `loan`, `security`, `account`, `kyc`). |
| `bankSettings` | Singleton document (`_id: "global_limits"`) storing default account limits, `largeTransactionAlertThreshold`, and `transferFeePercent`. |

---

## 9. Security Implementation

- **Cryptographic Hashing**: Transaction PINs and 2FA OTPs are salted (`16` random bytes) and hashed with `scrypt` (`dkLen: 64`) and verified using `crypto.timingSafeEqual`. Walk-in customer passwords match Better-Auth's exact scrypt parameters (`N:16384, r:16, p:1`).
- **NoSQL Injection Prevention**: All string inputs pass through `asString()` and `escapeRegex()` before querying MongoDB; IDs are validated with strict 24-hex `isValidObjectId()`.
- **XSS URL Validation**: `isSafeUrl()` permits only `http://`, `https://`, relative `/`, or size-bounded image/PDF base64 data URIs.
- **Zero Secret Leakage**: `transactionPinHash` and `twoFactorChallenge` are stripped from all API responses.
- **CORS & Cookies**: Express restricts CORS to `CLIENT_URL` with `credentials: true` and explicit allowed headers (`Authorization`, `Cookie`, `Idempotency-Key`).

---

## 10. Environment Variables

### Frontend (`.env.local` in Next.js project)
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000
BETTER_AUTH_SECRET=replace-with-32-plus-char-random-secret
BETTER_AUTH_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/finova_db
```

### Backend (`.env` in Express API project)
```env
PORT=5000
CLIENT_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/finova_db
DB_NAME=finova_db
```

---

## 11. Local Setup & Run Instructions

> **Prerequisite**: MongoDB Atlas (or a MongoDB Replica Set) is required because `session.withTransaction()` uses multi-document ACID transactions.

```bash
# 1. Start the Express + MongoDB Backend (http://localhost:5000)
cd finova-server
npm install
npm run dev

# 2. Start the Next.js Frontend (http://localhost:3000)
cd finova-client
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 12. Deployment Instructions

1. **Database**: Provision MongoDB Atlas (`M0` or higher; Atlas clusters include replica sets enabled by default for ACID transactions). Allow network access for your backend host.
2. **Backend (Render / Railway / Fly.io)**:
   - Deploy `index.ts` (compile TypeScript or run with `tsx`/`node dist/index.js`).
   - Set `MONGODB_URI`, `DB_NAME=finova_db`, `PORT`, and `CLIENT_URL=https://your-frontend.vercel.app`.
3. **Frontend (Vercel)**:
   - Set `NEXT_PUBLIC_API_URL=https://your-backend-domain.com`, `NEXT_PUBLIC_APP_URL=https://your-frontend.vercel.app`, `BETTER_AUTH_URL=https://your-frontend.vercel.app`, `BETTER_AUTH_SECRET`, and `MONGODB_URI`.
   - Ensure Better-Auth `trustedOrigins` in `src/app/lib/auth.ts` includes your production Vercel URL.

---

## 13. Demo Credentials

| Role | Email | Password | Transaction PIN |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@finova.bank` | `<set-your-demo-admin-password>` | `—` |
| **Bank Staff** | `staff@finova.bank` | `<set-your-demo-staff-password>` | `—` |
| **Customer (Verified)** | `customer@finova.bank` | `<set-your-demo-customer-password>` | `1234` |

*(Update the credentials above with the actual seeded accounts in your `finova_db` database before submission.)*