"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  ArrowLeftRight,
  ArrowDownUp,
  History,
  Landmark,
  FileText,
  ArrowRight,
} from "lucide-react";
import Navbar, { NavbarUser } from "@/components/Navbar";
import Footer from "@/components/Footer";
import { authClient } from "@/app/lib/auth-client";
import {
  BANKING_SERVICE_ROUTES,
  buildLoginRedirectUrl,
  normalizeRole,
} from "@/lib/navigation";

const SERVICES = [
  {
    key: "accounts",
    title: "Bank Accounts",
    description: "Open and manage Savings, Current, and Business accounts.",
    icon: Wallet,
  },
  {
    key: "transfer",
    title: "Fund Transfer",
    description: "Transfer money between Finova accounts with PIN confirmation.",
    icon: ArrowLeftRight,
  },
  {
    key: "deposits",
    title: "Deposits & Withdrawals",
    description: "Submit deposit or withdrawal requests and track staff approval.",
    icon: ArrowDownUp,
  },
  {
    key: "transactions",
    title: "Transaction History",
    description: "Inspect every credit, debit, transfer, and loan payment.",
    icon: History,
  },
  {
    key: "loans",
    title: "Loan Services",
    description: "Apply for personal or business loans and manage repayments.",
    icon: Landmark,
  },
  {
    key: "statements",
    title: "Account Statements",
    description: "Filter activity by date and export transaction summaries.",
    icon: FileText,
  },
];

export default function ServicesPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = (session?.user as NavbarUser | undefined) ?? null;
  const isLoggedIn = Boolean(user);
  const role = isLoggedIn ? normalizeRole(user?.role) : "guest";

  const handleOpenService = (key: string) => {
    const cfg = BANKING_SERVICE_ROUTES[key];
    if (!cfg) return;
    if (!isLoggedIn || role === "guest") {
      router.push(buildLoginRedirectUrl(cfg.customerHref));
      return;
    }
    if (role === "staff") {
      router.push(cfg.staffHref || "/dashboard/staff");
      return;
    }
    if (role === "admin") {
      router.push(cfg.adminHref || "/dashboard/admin");
      return;
    }
    router.push(cfg.customerHref);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#102A43]">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#1D8A78]">Finova Services</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43]">
            Digital banking services tailored to your account
          </h1>
          <p className="mt-3 text-base text-[#344054]">
            Browse all banking capabilities. Guests are prompted to sign in and returned directly
            to their chosen service.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="rounded-2xl bg-white p-6 border border-[#102A43]/[0.08] flex flex-col justify-between"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF5F1] text-[#1D8A78]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[#102A43]">{item.title}</h2>
                  <p className="mt-2 text-sm text-[#344054] leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenService(item.key)}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D8A78] hover:text-[#102A43] transition-colors cursor-pointer"
                >
                  <span>Open Service</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </main>
      <Footer isLoggedIn={isLoggedIn} userRole={role} />
    </div>
  );
}