"use client";

import React, { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import Navbar, { NavbarUser } from "@/components/Navbar";
import Footer from "@/components/Footer";
import { authClient } from "@/app/lib/auth-client";
import {
  ACCOUNT_TYPES_CATALOG,
  AccountSlug,
  buildLoginRedirectUrl,
  normalizeRole,
} from "@/lib/navigation";

function AccountDetailContent() {
  const params = useParams<{ type: string }>();
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const user = (session?.user as NavbarUser | undefined) ?? null;
  const isLoggedIn = Boolean(user);
  const role = isLoggedIn ? normalizeRole(user?.role) : "guest";

  const slug = (params?.type || "").toLowerCase() as AccountSlug;
  const account = ACCOUNT_TYPES_CATALOG[slug] || ACCOUNT_TYPES_CATALOG.savings;

  const customerTarget = `/dashboard/customer/accounts?open=${account.apiType}`;

  const handleApplyClick = () => {
    if (!isLoggedIn || role === "guest") {
      router.push(buildLoginRedirectUrl(customerTarget));
      return;
    }
    if (role === "customer") {
      router.push(customerTarget);
      return;
    }
    router.push(role === "admin" ? "/dashboard/admin/accounts" : "/dashboard/staff/accounts");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] dark:bg-slate-950 text-[#102A43] dark:text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <button
          type="button"
          onClick={() => router.push("/#accounts")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D8A78] dark:text-teal-400 hover:text-[#102A43] dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Account Types</span>
        </button>

        <section className="rounded-3xl bg-white dark:bg-slate-900 p-7 sm:p-10 border border-[#102A43]/[0.08] dark:border-slate-800">
          <p className="text-sm font-semibold text-[#1D8A78] dark:text-teal-400">
            {account.category}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] dark:text-white">
            {account.name}
          </h1>
          <p className="mt-3 text-base text-[#344054] dark:text-slate-300 leading-relaxed max-w-2xl">
            {account.description}
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="rounded-xl bg-[#EAF5F1] dark:bg-teal-950/40 p-4 border border-transparent dark:border-teal-900/50">
              <p className="text-xs font-medium text-[#344054] dark:text-slate-300">
                Minimum Balance
              </p>
              <p className="mt-1 text-base font-bold text-[#102A43] dark:text-white">
                {account.minBalanceText}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F7FA] dark:bg-slate-800/70 p-4 border border-[#102A43]/[0.06] dark:border-slate-700/60">
              <p className="text-xs font-medium text-[#344054] dark:text-slate-300">
                Daily Transfer Limit
              </p>
              <p className="mt-1 text-base font-bold text-[#102A43] dark:text-white">
                {account.dailyTransferLimitText}
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F7FA] dark:bg-slate-800/70 p-4 border border-[#102A43]/[0.06] dark:border-slate-700/60">
              <p className="text-xs font-medium text-[#344054] dark:text-slate-300">
                Single Transaction Cap
              </p>
              <p className="mt-1 text-base font-bold text-[#102A43] dark:text-white">
                {account.maxTransactionText}
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-[#102A43] dark:text-white">
                Key Highlights
              </h2>
              <ul className="mt-3 space-y-2.5">
                {account.bestFor.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[#344054] dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1D8A78] dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-base font-bold text-[#102A43] dark:text-white">
                Account Opening Workflow
              </h2>
              <ul className="mt-3 space-y-2.5">
                {account.eligibility.map((step) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 text-sm text-[#344054] dark:text-slate-300"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#1D8A78] dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-9 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleApplyClick}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <span>
                {role === "staff" || role === "admin"
                  ? `Manage ${account.apiType} Accounts`
                  : `Apply / Open ${account.name}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => router.push("/#faq")}
              className="px-5 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-[#344054] dark:text-slate-200 hover:bg-[#F5F7FA] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Read Account FAQs
            </button>
          </div>
        </section>
      </main>

      <Footer isLoggedIn={isLoggedIn} userRole={role} />
    </div>
  );
}

export default function AccountDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-slate-950 text-sm text-slate-500 dark:text-slate-400">
          Loading account details...
        </div>
      }
    >
      <AccountDetailContent />
    </Suspense>
  );
}