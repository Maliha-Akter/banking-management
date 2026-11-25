"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowRight, Wallet } from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import { buildLoginRedirectUrl, getDashboardPath, normalizeRole } from "@/lib/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface CustomerServiceGuardProps {
  children: React.ReactNode;
  requireActiveAccount?: boolean;
  returnPath: string;
}

export default function CustomerServiceGuard({
  children,
  requireActiveAccount = true,
  returnPath,
}: CustomerServiceGuardProps) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [checking, setChecking] = useState(true);
  const [blockReason, setBlockReason] = useState<{
    title: string;
    statusLabel: string;
    message: string;
    actionLabel: string;
    actionHref: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function verifyCustomerEligibility() {
      if (isPending) return;

      if (!session?.user) {
        router.replace(buildLoginRedirectUrl(returnPath));
        return;
      }

      const role = normalizeRole((session.user as { role?: string }).role);
      if (role !== "customer") {
        router.replace("/unauthorized");
        return;
      }

      try {
        const tokenRes = await authClient.token();
        const jwt = tokenRes?.data?.token;
        if (!jwt) {
          if (active) setChecking(false);
          return;
        }

        const headers = { Authorization: `Bearer ${jwt}` };
        const [profileRes, accountsRes] = await Promise.all([
          fetch(`${API_URL}/api/user/profile`, { headers }),
          requireActiveAccount
            ? fetch(`${API_URL}/api/accounts`, { headers })
            : Promise.resolve(null),
        ]);

        const profileJson = profileRes.ok ? await profileRes.json() : null;
        const userData = profileJson?.data;
        const isVerified = Boolean(
          userData?.kycVerified || userData?.verificationStatus === "verified"
        );
        const verificationStatus: string = userData?.verificationStatus || "incomplete";

        if (!isVerified) {
          if (active) {
            setBlockReason({
              title: "Account verification required",
              statusLabel:
                verificationStatus === "pending"
                  ? "Verification pending"
                  : verificationStatus === "correction_required"
                    ? "Profile update required"
                    : "Verification incomplete",
              message:
                "Please complete your profile verification and bank account setup before using this service.",
              actionLabel: "Complete Your Profile",
              actionHref: "/dashboard/customer/profile",
            });
            setChecking(false);
          }
          return;
        }

        if (requireActiveAccount && accountsRes) {
          const accountsJson = accountsRes.ok ? await accountsRes.json() : null;
          const accountsList = Array.isArray(accountsJson?.data) ? accountsJson.data : [];
          const hasActive = accountsList.some(
            (acc: { status?: string }) => acc.status === "Active"
          );

          if (!hasActive) {
            if (active) {
              setBlockReason({
                title: "Active bank account required",
                statusLabel: "No active account found",
                message:
                  "Your profile is verified, but you need at least one active bank account before initiating transfers, deposits, withdrawals, or loans.",
                actionLabel: "Open or View Accounts",
                actionHref: "/dashboard/customer/accounts",
              });
              setChecking(false);
            }
            return;
          }
        }

        if (active) {
          setBlockReason(null);
          setChecking(false);
        }
      } catch {
        if (active) setChecking(false);
      }
    }

    verifyCustomerEligibility();
    return () => {
      active = false;
    };
  }, [isPending, session, requireActiveAccount, returnPath, router]);

  if (isPending || checking) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-[#344054]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#1D8A78] border-t-transparent" />
          <span>Checking account verification status...</span>
        </div>
      </div>
    );
  }

  if (blockReason) {
    return (
      <div className="max-w-xl mx-auto my-10 rounded-2xl bg-white p-7 border border-[#102A43]/10 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F2B84B]/20 text-[#102A43]">
            {blockReason.actionHref.includes("accounts") ? (
              <Wallet className="w-6 h-6" />
            ) : (
              <ShieldAlert className="w-6 h-6" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-[#1D8A78]">{blockReason.statusLabel}</p>
            <h2 className="mt-1 text-xl font-bold text-[#102A43]">{blockReason.title}</h2>
            <p className="mt-2 text-sm text-[#344054] leading-relaxed">{blockReason.message}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => router.push(blockReason.actionHref)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <span>{blockReason.actionLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => router.push(getDashboardPath("customer"))}
                className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-[#344054] hover:bg-[#F5F7FA] transition-colors cursor-pointer"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}