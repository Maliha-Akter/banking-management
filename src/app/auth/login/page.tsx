"use client";

import React, { useEffect, useState, Suspense } from "react";
import { Button, Link, TextField, Label, InputGroup } from "@heroui/react";
import {
  Eye,
  EyeOff,
  AtSign,
  Lock,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import { type User } from "@/app/lib/auth";
import { toast } from "react-toastify";
import { useRouter, useSearchParams } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import {
  getDashboardPath,
  isDestinationAllowedForRole,
  sanitizeReturnTo,
} from "@/lib/navigation";

type FinovaUser = User & {
  role?: "admin" | "staff" | "customer" | string;
};

function FinovaMark() {
  return (
    <svg
      width="30"
      height="24"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d="M1 2.5C1 1.67 1.67 1 2.5 1H22.5L26 5.5H4.5L1 2.5Z" fill="#5EBFA2" />
      <path d="M4.5 7.5H25.5L29 12H8L4.5 7.5Z" fill="#7AD1B8" />
      <path d="M8 14H28L31 18.5H11L8 14Z" fill="#B5E5D6" />
      <path d="M11 20.5H27.5L30.5 25H14.5C13.2 25 11.9 24.3 11.3 23.1L11 20.5Z" fill="#F2BE42" />
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const rawRedirect = searchParams.get("returnTo") || searchParams.get("callbackUrl");
  const safeReturnTo = sanitizeReturnTo(rawRedirect);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // Rule 7: If already logged in, redirect away from /auth/login
  useEffect(() => {
    if (isPending || isLoading) return;
    if (session?.user) {
      const userRole = (session.user as FinovaUser).role;
      const target =
        safeReturnTo && isDestinationAllowedForRole(safeReturnTo, userRole)
          ? safeReturnTo
          : getDashboardPath(userRole);
      router.replace(target);
    }
  }, [isPending, isLoading, session, safeReturnTo, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (error) {
        toast.error(error.message || "Invalid email or password.");
        setIsLoading(false);
        return;
      }

      toast.success("Welcome back to Finova!");
      const sessionResult = await authClient.getSession();
      const userRole = (sessionResult.data?.user as FinovaUser | undefined)?.role;

      const destination =
        safeReturnTo && isDestinationAllowedForRole(safeReturnTo, userRole)
          ? safeReturnTo
          : getDashboardPath(userRole);

      router.replace(destination);
      router.refresh();
    } catch {
      toast.error("An unexpected error occurred during sign in.");
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: safeReturnTo || "/dashboard/customer",
      });
    } catch {
      toast.error("Failed to sign in with Google.");
      setIsLoading(false);
    }
  };

  const registerHref = safeReturnTo
    ? `/auth/register?returnTo=${encodeURIComponent(safeReturnTo)}`
    : "/auth/register";

  if (isPending || session?.user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] text-[#1B2330] text-sm font-medium">
        Checking session...
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] p-4 sm:p-6">
      <div className="w-full max-w-[460px] rounded-[28px] bg-white border border-[#1B2330]/[0.08] shadow-[0_20px_50px_-16px_rgba(27,35,48,0.12)] overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#5EBFA2] via-[#88D8BE] to-[#F2BE42]" />

        <div className="p-7 sm:p-9">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="flex items-center gap-2.5">
              <FinovaMark />
              <span className="text-lg font-extrabold tracking-tight text-[#1B2330]">
                Finova
              </span>
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3C9E82]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Secure Banking
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#1B2330] tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {safeReturnTo
                ? "Sign in to continue to your requested banking page."
                : "Sign in to manage your accounts, transfers, and loans."}
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <TextField
              isRequired
              type="email"
              value={email}
              onChange={setEmail}
              className="flex flex-col gap-1.5"
            >
              <Label className="text-xs font-semibold text-[#1B2330]/80">
                Email Address
              </Label>
              <InputGroup className="border border-slate-200 rounded-xl px-3 bg-[#EFF6F3]/45 focus-within:border-[#5EBFA2] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                <InputGroup.Prefix>
                  <AtSign className="text-slate-400" size={16} />
                </InputGroup.Prefix>
                <InputGroup.Input
                  className="bg-transparent py-2.5 text-sm text-[#1B2330] outline-none placeholder:text-slate-400"
                  placeholder="name@finova.bank"
                />
              </InputGroup>
            </TextField>

            <TextField
              isRequired
              type={isVisible ? "text" : "password"}
              value={password}
              onChange={setPassword}
              className="flex flex-col gap-1.5"
            >
              <div className="flex justify-between items-center">
                <Label className="text-xs font-semibold text-[#1B2330]/80">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((v) => !v)}
                  className="text-xs font-semibold text-[#3C9E82] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <InputGroup className="border border-slate-200 rounded-xl px-3 bg-[#EFF6F3]/45 focus-within:border-[#5EBFA2] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#5EBFA2]/20 transition-all">
                <InputGroup.Prefix>
                  <Lock className="text-slate-400" size={16} />
                </InputGroup.Prefix>
                <InputGroup.Input
                  className="bg-transparent py-2.5 text-sm text-[#1B2330] outline-none placeholder:text-slate-400"
                  placeholder="••••••••"
                />
                <InputGroup.Suffix>
                  <button
                    type="button"
                    onClick={() => setIsVisible((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="text-slate-400 hover:text-[#1B2330] cursor-pointer"
                  >
                    {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </InputGroup.Suffix>
              </InputGroup>
            </TextField>

            {showForgotHelp && (
              <div className="rounded-xl bg-[#EFF6F3] border border-[#5EBFA2]/30 px-3.5 py-2.5 text-xs text-[#1B2330]">
                Need help resetting your password? Reach out via our{" "}
                <Link href="/contact" className="font-semibold text-[#3C9E82] underline">
                  Contact Support
                </Link>{" "}
                page.
              </div>
            )}

            <Button
              type="submit"
              isDisabled={isLoading}
              className="w-full h-11 mt-1 rounded-full font-bold text-sm text-[#1B2330] bg-[#88D8BE] hover:bg-[#73CCB0] flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{isLoading ? "Signing in..." : "Sign In to Finova"}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>

          <div className="mt-5 flex flex-col gap-3">
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="absolute bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400">
                or continue with
              </span>
            </div>

            <Button
              type="button"
              isDisabled={isLoading}
              onPress={handleGoogleLogin}
              className="w-full h-11 rounded-xl font-semibold text-sm bg-white border border-slate-200 text-[#1B2330] hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <FcGoogle size={20} />
              <span>Continue with Google</span>
            </Button>

            <p className="text-center text-xs text-slate-500 mt-1">
              New to Finova?{" "}
              <Link
                href={registerHref}
                className="text-[#3C9E82] hover:underline font-bold"
              >
                Open an Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-[#EFF6F3] text-[#1B2330] text-sm font-medium">
          Loading Finova Sign In...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}