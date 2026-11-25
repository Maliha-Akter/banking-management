"use client";

import React, { useState } from "react";
import {
  Wallet,
  Clock,
  ArrowLeftRight,
  ArrowDownCircle,
  Landmark,
  FileText,
  Bell,
  Lock,
  ShieldCheck,
  KeyRound,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";

const SMART_FEATURES = [
  {
    title: "Multiple Account Management",
    description:
      "Hold Savings, Current, and Business accounts under one profile and switch balances cleanly.",
    icon: Wallet,
  },
  {
    title: "Real-Time Transaction Records",
    description:
      "Every transfer, deposit, withdrawal, and loan repayment is logged immediately with clear references.",
    icon: Clock,
  },
  {
    title: "Secure Fund Transfers",
    description:
      "Move funds between active Finova accounts with atomic balance checks and daily transfer limits.",
    icon: ArrowLeftRight,
  },
  {
    title: "Deposit and Withdrawal Requests",
    description:
      "Submit deposit or withdrawal requests online and track staff review status step by step.",
    icon: ArrowDownCircle,
  },
  {
    title: "Loan Application Tracking",
    description:
      "Apply for loans, follow staff and admin approval stages, and record scheduled repayments.",
    icon: Landmark,
  },
  {
    title: "Downloadable Statements",
    description:
      "Filter account activity by date or transaction type and export clean records anytime.",
    icon: FileText,
  },
  {
    title: "Transaction Notifications",
    description:
      "Receive timely alerts inside your navbar bell when transfers, approvals, or account updates occur.",
    icon: Bell,
  },
];

const SECURITY_PILLARS = [
  {
    title: "Protected Authentication",
    description:
      "Session-backed sign-in and strict role-based access control separate customer, staff, and admin portals.",
    icon: Lock,
  },
  {
    title: "Account Protection",
    description:
      "Profile KYC verification, account ownership checks, and Active/Frozen status validation guard every account.",
    icon: ShieldCheck,
  },
  {
    title: "Transaction Verification",
    description:
      "Transfers require transaction PIN verification alongside minimum balance and daily limit enforcement.",
    icon: KeyRound,
  },
];

const FAQ_ITEMS = [
  {
    question: "How can I create a Finova account?",
    answer:
      "Click Open an Account (or Register), enter your name, email, phone number, and password, and select the Customer role. Once registered, complete your profile information so staff can verify your identity.",
  },
  {
    question: "How do I open a bank account?",
    answer:
      "After registering and completing your KYC profile verification, go to My Accounts and submit an account request for a Savings, Current, or Business account. Staff or an administrator will review and activate it.",
  },
  {
    question: "What types of bank accounts are available?",
    answer:
      "Finova offers Savings Accounts for personal saving, Current Accounts for frequent everyday transactions, and Business Accounts for managing business cash flow and higher transfer limits.",
  },
  {
    question: "How can I transfer money?",
    answer:
      "Once your profile is verified, you have an active bank account, and your Transaction PIN is set, open the Transfer page, select your source account, enter the recipient account number and amount, and confirm with your PIN.",
  },
  {
    question: "How do deposits and withdrawals work?",
    answer:
      "Customers submit a deposit or withdrawal request from their dashboard specifying the account and amount. Bank staff review the request, and approved updates are reflected directly in your account balance and transaction history.",
  },
  {
    question: "Can I apply for a loan?",
    answer:
      "Yes. Verified customers with an active bank account can submit a loan application from the Loans page, track staff and admin review progress, and make repayments toward approved loans.",
  },
  {
    question: "How can I check my transaction history?",
    answer:
      "Open Transactions from your navigation bar or dashboard to view chronological credits, debits, filters by type or status, and exportable account statement views.",
  },
  {
    question: "What should I do if my account is blocked?",
    answer:
      "If your user profile is deactivated/blocked or a bank account is frozen, transactions are paused for protection. Contact Finova support or reach out to an administrator to review your account status.",
  },
];

export default function LandingSections() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <>
      {/* 7. Smart Banking Features (Soft Mint Surface) */}
      <section id="features" className="bg-[#EAF5F1] py-20 border-y border-[#102A43]/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#1D8A78]">Smart Banking Features</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
              Practical tools built for everyday financial clarity
            </h2>
            <p className="mt-3 text-base text-[#344054] leading-relaxed">
              Every essential account workflow sits in one structured workspace without clutter.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SMART_FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className={`rounded-2xl bg-white p-6 border border-[#102A43]/[0.08] transition-transform duration-200 hover:-translate-y-0.5 ${
                    index === 0 ? "sm:col-span-2 lg:col-span-2" : ""
                  }`}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF5F1] text-[#1D8A78]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#102A43]">{feature.title}</h3>
                  <p className="mt-1.5 text-sm text-[#344054] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Security & Protection */}
      <section id="security" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-semibold text-[#1D8A78]">Security matters</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
                Your Financial Information Deserves Protection.
              </h2>
              <p className="text-base text-[#344054] leading-relaxed">
                Finova is designed with controlled access, transaction validation, and account-level
                checks across every step of your banking workflow.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {SECURITY_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl bg-[#F5F7FA] p-6 border border-[#102A43]/[0.08]"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102A43] text-[#88D8BE]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#102A43]">{pillar.title}</h3>
                    <p className="mt-2 text-sm text-[#344054] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Financial Overview & Benefits */}
      <section className="bg-[#F5F7FA] py-20 border-t border-[#102A43]/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-semibold text-[#1D8A78]">Financial overview</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
                Clear visibility from daily balances to loan schedules
              </h2>
              <p className="text-base text-[#344054] leading-relaxed">
                Keep personal savings, everyday transactions, and credit tracking organized inside
                one unified dashboard built for speed and transparency.
              </p>
              <ul className="space-y-3 pt-1">
                {[
                  "View consolidated balances across Savings, Current, and Business accounts.",
                  "Verify transfer limits and minimum balance rules before confirming payments.",
                  "Follow staff and admin review updates on requests and loans in real time.",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#344054]">
                    <CheckCircle2 className="w-4 h-4 text-[#1D8A78] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-white p-6 sm:p-8 border border-[#102A43]/[0.08] shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-[#344054]">
                      Illustrative dashboard summary
                    </p>
                    <p className="text-lg font-bold text-[#102A43] mt-0.5">
                      Organized Role Portals
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1D8A78]">Demo overview</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-[#EAF5F1] p-4">
                    <p className="text-xs font-medium text-[#344054]">Customer Portal</p>
                    <p className="mt-1 text-sm font-bold text-[#102A43]">
                      Accounts, Transfers & Loans
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5F7FA] p-4 border border-[#102A43]/[0.06]">
                    <p className="text-xs font-medium text-[#344054]">Staff Portal</p>
                    <p className="mt-1 text-sm font-bold text-[#102A43]">
                      KYC & Request Verification
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5F7FA] p-4 border border-[#102A43]/[0.06]">
                    <p className="text-xs font-medium text-[#344054]">Admin Portal</p>
                    <p className="mt-1 text-sm font-bold text-[#102A43]">
                      Oversight & Bank Settings
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Frequently Asked Questions */}
      <section id="faq" className="bg-white py-20 border-t border-[#102A43]/[0.06]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-sm font-semibold text-[#1D8A78]">Support &amp; Answers</p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-base text-[#344054]">
              Everything you need to know about opening accounts, verifying your profile, and
              using Finova services.
            </p>
          </div>

          <div className="mt-10 divide-y divide-[#102A43]/10 rounded-2xl border border-[#102A43]/10 bg-[#F5F7FA]/60">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.question} className="px-5 sm:px-6">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78] rounded-lg"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#102A43]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#1D8A78] shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-sm text-[#344054] leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}