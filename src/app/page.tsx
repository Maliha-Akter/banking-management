"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowLeftRight,
  BarChart3,
  Smartphone,
  Wallet,
  ArrowDownUp,
  History,
  Landmark,
  FileText,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import Navbar, { NavbarUser } from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBankingVisual from "@/components/landing/HeroBankingVisual";
import LandingSections from "@/components/landing/LandingSections";
import AccessNoticeModal, {
  AccessNoticeState,
} from "@/components/landing/AccessNoticeModal";
import { authClient } from "@/app/lib/auth-client";
import {
  ACCOUNT_TYPES_CATALOG,
  BANKING_SERVICE_ROUTES,
  buildLoginRedirectUrl,
  getDashboardPath,
  normalizeRole,
} from "@/lib/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const TRUST_HIGHLIGHTS = [
  {
    title: "Secure Banking",
    subtitle: "Protected account access",
    icon: ShieldCheck,
  },
  {
    title: "Easy Transfers",
    subtitle: "Convenient internal transfers",
    icon: ArrowLeftRight,
  },
  {
    title: "Smart Tracking",
    subtitle: "Monitor your transactions",
    icon: BarChart3,
  },
  {
    title: "Digital Access",
    subtitle: "Access across devices",
    icon: Smartphone,
  },
];

const SERVICE_CARDS = [
  {
    key: "accounts",
    title: "Bank Accounts",
    description: "Explore savings, current and business accounts.",
    cta: "Explore Accounts",
    icon: Wallet,
  },
  {
    key: "transfer",
    title: "Fund Transfer",
    description: "Transfer funds between your bank accounts.",
    cta: "Explore Transfers",
    icon: ArrowLeftRight,
  },
  {
    key: "deposits",
    title: "Deposits & Withdrawals",
    description: "Submit and track banking requests.",
    cta: "Explore Requests",
    icon: ArrowDownUp,
  },
  {
    key: "transactions",
    title: "Transaction History",
    description: "Review your financial activities.",
    cta: "View History",
    icon: History,
  },
  {
    key: "loans",
    title: "Loan Services",
    description: "Explore loan applications and repayment tracking.",
    cta: "Explore Loans",
    icon: Landmark,
  },
  {
    key: "statements",
    title: "Account Statements",
    description: "Access and export account activity.",
    cta: "Explore Statements",
    icon: FileText,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Register with your basic information and create your customer profile.",
  },
  {
    step: "02",
    title: "Verify Your Information",
    description:
      "Submit your information for verification and complete the bank account opening process.",
  },
  {
    step: "03",
    title: "Start Banking",
    description:
      "Manage accounts, transfer money, monitor transactions and explore loan services.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  const user = (session?.user as NavbarUser | undefined) ?? null;
  const isLoggedIn = Boolean(user);
  const role = isLoggedIn ? normalizeRole(user?.role) : "guest";

  const [customerEligibility, setCustomerEligibility] = useState<{
    loaded: boolean;
    kycVerified: boolean;
    verificationStatus: string;
    hasActiveAccount: boolean;
  }>({
    loaded: false,
    kycVerified: false,
    verificationStatus: "incomplete",
    hasActiveAccount: false,
  });

  const [notice, setNotice] = useState<AccessNoticeState | null>(null);

  // Silently inspect verification & active account status for logged-in customers (Scenario E)
  useEffect(() => {
    let active = true;
    async function loadCustomerEligibility() {
      if (!isLoggedIn || role !== "customer") {
        if (active) {
          setCustomerEligibility({
            loaded: false,
            kycVerified: false,
            verificationStatus: "incomplete",
            hasActiveAccount: false,
          });
        }
        return;
      }

      try {
        const tokenRes = await authClient.token();
        const jwt = tokenRes?.data?.token;
        if (!jwt) return;

        const headers = { Authorization: `Bearer ${jwt}` };
        const [profileRes, accountsRes] = await Promise.all([
          fetch(`${API_URL}/api/user/profile`, { headers }),
          fetch(`${API_URL}/api/accounts`, { headers }),
        ]);

        const profileJson = profileRes.ok ? await profileRes.json() : null;
        const accountsJson = accountsRes.ok ? await accountsRes.json() : null;

        const profileUser = profileJson?.data;
        const accountsList = Array.isArray(accountsJson?.data) ? accountsJson.data : [];

        if (active) {
          setCustomerEligibility({
            loaded: true,
            kycVerified: Boolean(
              profileUser?.kycVerified || profileUser?.verificationStatus === "verified"
            ),
            verificationStatus: profileUser?.verificationStatus || "incomplete",
            hasActiveAccount: accountsList.some(
              (acc: { status?: string }) => acc.status === "Active"
            ),
          });
        }
      } catch {
        // Guard inside the target route still enforces on entry
      }
    }

    loadCustomerEligibility();
    return () => {
      active = false;
    };
  }, [isLoggedIn, role]);

  const scrollToServices = () => {
    const el = document.getElementById("services");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push("/services");
    }
  };

  /**
   * Authentication-aware & role-aware service routing (Rules 1, 4, 5 & Scenarios A-E)
   */
  const handleServiceAction = (serviceKey: string) => {
    const config = BANKING_SERVICE_ROUTES[serviceKey];
    if (!config) return;

    // Guest: preserve intended destination in ?returnTo=...
    if (!isLoggedIn || role === "guest") {
      router.push(buildLoginRedirectUrl(config.customerHref));
      return;
    }

    // Staff: route to permitted staff page or explain customer-only restriction
    if (role === "staff") {
      if (config.staffBlockedReason) {
        setNotice({
          open: true,
          kind: "role_restricted",
          title: `${config.label} requires a Customer account`,
          statusLabel: "Staff Role Notice",
          message: config.staffBlockedReason,
          primaryLabel: "Open Staff Transactions",
          primaryHref: config.staffHref || "/dashboard/staff",
        });
        return;
      }
      router.push(config.staffHref || "/dashboard/staff");
      return;
    }

    // Admin: route to permitted admin page or explain customer-only restriction
    if (role === "admin") {
      if (config.adminBlockedReason) {
        setNotice({
          open: true,
          kind: "role_restricted",
          title: `${config.label} is a Customer service`,
          statusLabel: "Admin Role Notice",
          message: config.adminBlockedReason,
          primaryLabel: "Open Admin Transactions",
          primaryHref: config.adminHref || "/dashboard/admin",
        });
        return;
      }
      router.push(config.adminHref || "/dashboard/admin");
      return;
    }

    // Customer: check profile verification & active account (Scenario E) before operational routes
    if (config.requiresVerifiedCustomer && customerEligibility.loaded) {
      if (!customerEligibility.kycVerified) {
        setNotice({
          open: true,
          kind: "verification_required",
          title: "Account verification required",
          statusLabel:
            customerEligibility.verificationStatus === "pending"
              ? "Verification pending"
              : customerEligibility.verificationStatus === "correction_required"
                ? "Profile update required"
                : "Verification incomplete",
          message:
            "Please complete your profile verification and bank account setup before using this service.",
          primaryLabel: "Complete Your Profile",
          primaryHref: "/dashboard/customer/profile",
        });
        return;
      }

      if (!customerEligibility.hasActiveAccount) {
        setNotice({
          open: true,
          kind: "verification_required",
          title: "Active bank account required",
          statusLabel: "No active account yet",
          message:
            "Your profile is verified, and you just need an active Savings, Current, or Business account before using this service.",
          primaryLabel: "Open Bank Account",
          primaryHref: "/dashboard/customer/accounts",
        });
        return;
      }
    }

    router.push(config.customerHref);
  };

  const handleGetStarted = () => {
    if (!isLoggedIn || role === "guest") {
      router.push("/auth/register");
      return;
    }
    router.push(getDashboardPath(role));
  };

  const accountCards = [
    ACCOUNT_TYPES_CATALOG.savings,
    ACCOUNT_TYPES_CATALOG.current,
    ACCOUNT_TYPES_CATALOG.business,
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#102A43]">
      {/* 1. Sticky Role-Aware Navbar */}
      <Navbar />

      <main className="flex-1">
        {/* 2. Hero Banner (Soft Mint Canvas + Animated Illustration) */}
        <section className="bg-[#EAF5F1] border-b border-[#102A43]/[0.06] overflow-x-clip">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column: Messaging & Auth-Aware CTAs */}
              <div className="lg:col-span-6 space-y-6">
                <p className="text-sm font-semibold text-[#1D8A78]">
                  Banking made simple
                </p>

                <div className="space-y-3">
                  <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08] text-[#102A43] text-balance">
                    Your Money. Your Control. Your Future.
                  </h1>
                  <p className="text-lg sm:text-xl font-semibold text-[#1D8A78]">
                    Smarter Banking Starts Here.
                  </p>
                </div>

                <p className="text-base sm:text-lg text-[#344054] leading-relaxed max-w-xl">
                  Experience a simpler way to manage your money. Explore accounts, transfer funds,
                  track transactions, and manage your financial activities — all in one place.
                </p>

                {/* Hero Buttons — Guest vs Logged-in Customer vs Staff/Admin */}
                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  {role === "guest" ? (
                    <>
                      <button
                        type="button"
                        onClick={scrollToServices}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.99] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43]"
                      >
                        <span>Explore Banking</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push("/auth/register")}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#F5F7FA] border border-[#102A43]/20 text-sm font-semibold text-[#102A43] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78]"
                      >
                        Open an Account
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => router.push(getDashboardPath(role))}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.99] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43]"
                      >
                        <span>
                          {role === "customer" ? "Go to My Dashboard" : "Open Dashboard"}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={scrollToServices}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#F5F7FA] border border-[#102A43]/20 text-sm font-semibold text-[#102A43] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78]"
                      >
                        Explore Services
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Right Column: Custom Animated Banking Illustration */}
              <div className="lg:col-span-6">
                <HeroBankingVisual />
              </div>
            </div>
          </div>
        </section>

        {/* 3. Trust / Banking Highlights */}
        <section className="bg-white border-b border-[#102A43]/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {TRUST_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF5F1] text-[#1D8A78]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#102A43]">{item.title}</h2>
                      <p className="text-xs text-[#344054] mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Explore Banking Services (6 Auth-Aware Cards) */}
        <section id="services" className="bg-[#F5F7FA] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#1D8A78]">Explore Banking Services</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
                Everything you need to manage accounts and transactions
              </h2>
              <p className="mt-3 text-base text-[#344054] leading-relaxed">
                {isLoggedIn
                  ? "Select a banking service below to jump directly to your workspace."
                  : "Browse what Finova offers. When you select a banking service, you can sign in and continue straight to that feature."}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {SERVICE_CARDS.map((card) => {
                const Icon = card.icon;
                const isDepositsCard = card.key === "deposits";
                return (
                  <div
                    key={card.key}
                    className="group rounded-2xl bg-white p-6 border border-[#102A43]/[0.08] flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1D8A78]/40"
                  >
                    <div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF5F1] text-[#1D8A78]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-[#102A43]">{card.title}</h3>
                      <p className="mt-2 text-sm text-[#344054] leading-relaxed">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4">
                      {isDepositsCard ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleServiceAction("deposits")}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D8A78] hover:text-[#102A43] transition-colors cursor-pointer"
                          >
                            <span>Deposits</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <span className="text-slate-300" aria-hidden="true">
                            /
                          </span>
                          <button
                            type="button"
                            onClick={() => handleServiceAction("withdrawals")}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D8A78] hover:text-[#102A43] transition-colors cursor-pointer"
                          >
                            <span>Withdrawals</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleServiceAction(card.key)}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D8A78] group-hover:text-[#102A43] transition-colors cursor-pointer"
                        >
                          <span>{card.cta}</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. How Finova Works (3 Steps + Auth-Aware Get Started) */}
        <section id="how-it-works" className="bg-white py-20 border-y border-[#102A43]/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-[#1D8A78]">How Finova Works</p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
                  From registration to verified digital banking in three steps
                </h2>
              </div>

              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isLoggedIn ? "Go to Dashboard" : "Get Started"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#F5F7FA] p-7 border border-[#102A43]/[0.08]"
                >
                  <span className="text-2xl font-extrabold text-[#1D8A78] tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#102A43]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#344054] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Explore Account Types (Savings, Current, Business -> Public Detail Pages) */}
        <section id="accounts" className="bg-[#F5F7FA] py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#1D8A78]">Account Types</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
                Choose an account structured for your goals
              </h2>
              <p className="mt-3 text-base text-[#344054] leading-relaxed">
                Explore each account type in detail before applying. Account opening follows
                profile verification and staff review.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {accountCards.map((account) => (
                <div
                  key={account.slug}
                  className="rounded-2xl bg-white p-7 border border-[#102A43]/[0.08] flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1D8A78]/40"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#1D8A78]">{account.category}</p>
                    <h3 className="mt-2 text-xl font-bold text-[#102A43]">{account.name}</h3>
                    <p className="mt-2.5 text-sm text-[#344054] leading-relaxed">
                      {account.tagline}
                    </p>

                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-[#344054] tabular-nums">
                      <p>{account.minBalanceText}</p>
                      <p>{account.dailyTransferLimitText}</p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => router.push(`/accounts/${account.slug}`)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#102A43] hover:text-[#1D8A78] transition-colors cursor-pointer"
                    >
                      <span>Explore {account.name}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7, 8, 9, 10. Smart Features, Security, Financial Overview & FAQ */}
        <LandingSections />

        {/* 11. Final Call-to-Action Banner */}
        <section className="bg-[#102A43] py-16 sm:py-20 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-br from-[#163858] to-[#102A43] border border-white/10 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl space-y-3">
                <p className="text-sm font-semibold text-[#88D8BE]">Start your journey</p>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
                  Ready to Experience Smarter Banking?
                </h2>
                <p className="text-base text-slate-300 leading-relaxed">
                  Explore a simpler way to manage your accounts, transfers, requests, and loans
                  with Finova.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 shrink-0">
                <button
                  type="button"
                  onClick={handleGetStarted}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1D8A78] hover:bg-[#249E8A] text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {role === "guest"
                      ? "Get Started"
                      : role === "admin"
                        ? "Admin Dashboard"
                        : role === "staff"
                          ? "Staff Dashboard"
                          : "Customer Dashboard"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={scrollToServices}
                  className="px-6 py-3.5 rounded-xl border border-white/25 hover:bg-white/10 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Services
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 12. Role-Aware Footer with Disclaimer */}
      <Footer
        isLoggedIn={isLoggedIn}
        userRole={role}
        onProtectedAction={handleServiceAction}
      />

      {/* Role / Verification Access Notice Modal */}
      <AccessNoticeModal
        notice={notice}
        onClose={() => setNotice(null)}
        onNavigate={(href) => router.push(href)}
      />
    </div>
  );
}