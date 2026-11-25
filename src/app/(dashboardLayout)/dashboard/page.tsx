"use client";

import React, { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient, type UserRole } from "@/app/lib/auth-client";

interface SessionUser {
  role?: UserRole | string;
}

function DashboardLoadingFallback() {
  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 bg-[#EFF6F3]/50 px-4">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#88D8BE]/45 border-t-[#3C9E82]" />
      <p className="text-sm font-medium text-[#1B2330]/80">
        Loading your Finova workspace...
      </p>
    </div>
  );
}

function DashboardRedirector() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;

    const user = session?.user as SessionUser | undefined;
    if (!user) {
      router.replace("/auth/login?callbackUrl=/dashboard");
      return;
    }

    const role = user.role;
    if (role === "admin") {
      router.replace("/dashboard/admin");
    } else if (role === "staff") {
      router.replace("/dashboard/staff");
    } else {
      router.replace("/dashboard/customer");
    }
  }, [session, isPending, router]);

  return <DashboardLoadingFallback />;
}

export default function DashboardRedirectPage() {
  return (
    <Suspense fallback={<DashboardLoadingFallback />}>
      <DashboardRedirector />
    </Suspense>
  );
}