"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Users, Landmark } from "lucide-react";
import Navbar, { NavbarUser } from "@/components/Navbar";
import Footer from "@/components/Footer";
import { authClient } from "@/app/lib/auth-client";
import { getDashboardPath, normalizeRole } from "@/lib/navigation";

export default function AboutPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const user = (session?.user as NavbarUser | undefined) ?? null;
  const isLoggedIn = Boolean(user);
  const role = isLoggedIn ? normalizeRole(user?.role) : "guest";

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#102A43]">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <section className="rounded-3xl bg-[#EAF5F1] p-8 sm:p-12 border border-[#102A43]/[0.07]">
          <p className="text-sm font-semibold text-[#1D8A78]">About Finova</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102A43] text-balance">
            Transparent digital banking workflows built around clarity and control
          </h1>
          <p className="mt-4 text-base text-[#344054] leading-relaxed max-w-2xl">
            Finova brings customer account management, staff KYC verification, and administrative
            financial oversight together inside a role-aware digital banking platform.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() =>
                router.push(isLoggedIn ? getDashboardPath(role) : "/auth/register")
              }
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <span>{isLoggedIn ? "Go to My Dashboard" : "Open an Account"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white p-6 border border-[#102A43]/[0.08]">
            <ShieldCheck className="w-6 h-6 text-[#1D8A78]" />
            <h2 className="mt-4 text-base font-bold text-[#102A43]">Verified Access</h2>
            <p className="mt-2 text-sm text-[#344054] leading-relaxed">
              Every customer completes profile KYC verification before initiating transfers,
              deposits, withdrawals, or loan applications.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 border border-[#102A43]/[0.08]">
            <Users className="w-6 h-6 text-[#1D8A78]" />
            <h2 className="mt-4 text-base font-bold text-[#102A43]">Role Separation</h2>
            <p className="mt-2 text-sm text-[#344054] leading-relaxed">
              Customers, bank staff, and administrators operate in dedicated portals with strict
              server-side permission enforcement.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 border border-[#102A43]/[0.08]">
            <Landmark className="w-6 h-6 text-[#1D8A78]" />
            <h2 className="mt-4 text-base font-bold text-[#102A43]">Audit-Ready Records</h2>
            <p className="mt-2 text-sm text-[#344054] leading-relaxed">
              Transfers, deposit/withdrawal approvals, and loan repayments maintain full reference
              histories across accounts.
            </p>
          </div>
        </section>
      </main>
      <Footer isLoggedIn={isLoggedIn} userRole={role} />
    </div>
  );
}