"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import DashboardSideBar from "@/components/DashboardSideBar";
import { authClient } from "@/app/lib/auth-client";
import {
  buildLoginRedirectUrl,
  getDashboardPath,
  normalizeRole,
} from "@/lib/navigation";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user as
    | { id?: string; email?: string; role?: string }
    | undefined;
  const role = normalizeRole(user?.role);

  const isRouteAllowed = React.useMemo(() => {
    if (!user) return false;
    if (pathname === "/dashboard") return false;
    if (pathname.startsWith("/dashboard/admin")) return role === "admin";
    if (pathname.startsWith("/dashboard/staff")) {
      return role === "staff" || role === "admin";
    }
    if (pathname.startsWith("/dashboard/customer")) return role === "customer";
    return true;
  }, [user, pathname, role]);

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      router.replace(buildLoginRedirectUrl(pathname || "/dashboard"));
      return;
    }

    if (pathname === "/dashboard") {
      router.replace(getDashboardPath(role));
      return;
    }

    if (!isRouteAllowed) {
      router.replace("/unauthorized");
    }
  }, [isPending, user, pathname, role, isRouteAllowed, router]);

  if (isPending || !user || !isRouteAllowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EFF6F3] dark:bg-slate-950 text-[#1B2330] dark:text-slate-100 p-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#1B2330]/[0.08] dark:border-slate-800 px-6 py-5 text-sm font-medium text-slate-600 dark:text-slate-300 shadow-sm">
          Verifying secure banking session...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#EFF6F3] dark:bg-slate-950 text-[#1B2330] dark:text-slate-100 transition-colors">
      <DashboardSideBar />

      <div className="flex-1 min-w-0">
        <div className="px-4 py-6 sm:px-6 sm:py-8 max-w-5xl w-full mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
}