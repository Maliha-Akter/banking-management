"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert, ArrowLeft, LogIn, Lock, LayoutDashboard } from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import { getDashboardPath } from "@/lib/navigation";

function FinovaMark() {
  return (
    <svg
      width="28"
      height="22"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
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

export default function UnauthorizedPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [isSwitching, setIsSwitching] = useState(false);

  const isSignedIn = Boolean(session?.user);
  const userRole = (session?.user as { role?: string } | undefined)?.role;

  const handleSwitchAccount = async () => {
    setIsSwitching(true);
    try {
      await authClient.signOut();
    } finally {
      router.push("/auth/login");
      router.refresh();
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-5rem)] items-center justify-center overflow-hidden bg-[#EFF6F3] px-4 py-12 sm:px-6">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-28 h-96 w-96 rounded-full bg-[#88D8BE]/25 blur-3xl" />
        <div className="absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-[#F2BE42]/15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-[28px] border border-[#1B2330]/[0.08] bg-white shadow-[0_20px_50px_-16px_rgba(27,35,48,0.12)]">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]" />

        <div className="p-8 sm:p-10">
          <div className="mb-8 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <FinovaMark />
              <span className="text-lg font-extrabold tracking-tight text-[#1B2330]">
                Finova
              </span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-rose-700">
              <Lock className="h-3 w-3" />
              Access Restricted
            </span>
          </div>

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600 shadow-xs">
            <ShieldAlert className="h-10 w-10" />
          </div>

          <p className="text-center text-6xl font-black tracking-tight text-[#1B2330] sm:text-7xl">
            {isSignedIn ? "403" : "401"}
          </p>

          <h1 className="mt-3 text-center text-2xl font-extrabold tracking-tight text-[#1B2330] sm:text-3xl">
            {isSignedIn ? "Permission Denied" : "Unauthorized Access"}
          </h1>

          <p className="mx-auto mt-3 max-w-md text-center text-sm leading-6 text-slate-500">
            {isSignedIn ? (
              <>
                Your current account{" "}
                {userRole ? (
                  <span className="font-semibold capitalize text-[#1B2330]">
                    ({userRole})
                  </span>
                ) : null}{" "}
                does not have permission to view this banking workspace. Return to
                your dashboard or switch to an authorized account.
              </>
            ) : (
              "You do not have sufficient permissions to access this banking page. Please sign in with an authorized Finova account or return to the homepage."
            )}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {isSignedIn ? (
              <Link
                href={getDashboardPath(userRole)}
                className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-6 text-sm font-bold text-[#1B2330] transition-all hover:bg-[#73CCB0] active:scale-[0.99]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Go to My Dashboard
              </Link>
            ) : (
              <Link
                href="/auth/login"
                className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#88D8BE] px-6 text-sm font-bold text-[#1B2330] transition-all hover:bg-[#73CCB0] active:scale-[0.99]"
              >
                <LogIn className="h-4 w-4" />
                Sign In to Finova
              </Link>
            )}

            {isSignedIn ? (
              <button
                type="button"
                disabled={isSwitching}
                onClick={handleSwitchAccount}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-[#1B2330] transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="h-4 w-4 text-[#3C9E82]" />
                {isSwitching ? "Signing out..." : "Switch Account"}
              </button>
            ) : (
              <Link
                href="/"
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-[#1B2330] transition-colors hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4 text-slate-500" />
                Back to Home
              </Link>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-400">
            <span>
              Error Code{" "}
              <span className="font-mono font-semibold text-[#1B2330]">
                {isSignedIn ? "403" : "401"}
              </span>
            </span>
            <span>
              {isSignedIn ? "Insufficient Role Privileges" : "Authentication Required"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}