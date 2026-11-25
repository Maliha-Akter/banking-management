"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  buildLoginRedirectUrl,
  getDashboardPath,
  normalizeRole,
} from "@/lib/navigation";

function FinovaLogoMark() {
  return (
    <svg
      width="32"
      height="26"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
    >
      <path d="M1 2.5C1 1.67 1.67 1 2.5 1H22.5L26 5.5H4.5L1 2.5Z" fill="#5EBFA2" />
      <path d="M4.5 7.5H25.5L29 12H8L4.5 7.5Z" fill="#7AD1B8" />
      <path d="M8 14H28L31 18.5H11L8 14Z" fill="#B5E5D6" />
      <path
        d="M11 20.5H27.5L30.5 25H14.5C13.2 25 11.9 24.3 11.3 23.1L11 20.5Z"
        fill="#F2BE42"
      />
    </svg>
  );
}

interface FooterProps {
  userRole?: string | null;
  isLoggedIn?: boolean;
  onProtectedAction?: (serviceKey: string) => void;
}

export default function Footer({
  userRole,
  isLoggedIn = false,
  onProtectedAction,
}: FooterProps) {
  const router = useRouter();
  const role = isLoggedIn ? normalizeRole(userRole) : "guest";

  const handleProtectedLink = (serviceKey: string, customerHref: string) => {
    if (typeof onProtectedAction === "function") {
      onProtectedAction(serviceKey);
      return;
    }
    if (!isLoggedIn) {
      router.push(buildLoginRedirectUrl(customerHref));
      return;
    }
    if (role === "customer") {
      router.push(customerHref);
      return;
    }
    router.push(getDashboardPath(role));
  };

  return (
    <footer className="bg-[#102A43] dark:bg-slate-950 text-white border-t border-white/10 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-4">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="group flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#88D8BE] rounded-lg"
            >
              <FinovaLogoMark />
              <span className="text-xl font-extrabold tracking-tight text-white">Finova</span>
            </button>
            <p className="text-sm text-slate-300 dark:text-slate-400 leading-relaxed max-w-sm">
              Simplifying digital banking through convenient account management, verified fund
              transfers, and transparent financial services.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#88D8BE] mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-slate-300 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/about")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/services")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Explore Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/contact")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#88D8BE] mb-4">Banking</h3>
            <ul className="space-y-2.5 text-sm text-slate-300 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/accounts/savings")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Savings Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => router.push("/accounts/current")}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Current Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedLink("transfer", "/dashboard/customer/transfer")
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Fund Transfer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedLink("loans", "/dashboard/customer/loans")
                  }
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Loan Services
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[#88D8BE] mb-4">Account</h3>
              <ul className="space-y-2.5 text-sm text-slate-300 dark:text-slate-400">
                {!isLoggedIn ? (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() => router.push("/auth/login")}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        Login
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => router.push("/auth/register")}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        Register
                      </button>
                    </li>
                  </>
                ) : null}
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        isLoggedIn
                          ? getDashboardPath(role)
                          : buildLoginRedirectUrl("/dashboard/customer")
                      )
                    }
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    My Dashboard
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#88D8BE] mb-3">Support</h3>
              <ul className="space-y-2 text-sm text-slate-300 dark:text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => router.push("/#faq")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    FAQs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => router.push("/contact")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact Support
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-slate-400">
          <p>&copy; 2026 Finova. All rights reserved.</p>
          <p className="max-w-2xl leading-relaxed text-slate-400">
            Finova is a demonstration digital banking platform built for educational and evaluation
            purposes. Displayed hero balances are demo figures and no real financial transactions are
            processed.
          </p>
        </div>
      </div>
    </footer>
  );
}