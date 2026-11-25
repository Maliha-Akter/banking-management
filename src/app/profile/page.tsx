"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/app/lib/auth-client";
import { buildLoginRedirectUrl, normalizeRole } from "@/lib/navigation";

export default function ProfileRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      router.replace(buildLoginRedirectUrl("/profile"));
      return;
    }
    const role = normalizeRole((session.user as { role?: string }).role);
    if (role === "customer") router.replace("/dashboard/customer/profile");
    else if (role === "admin") router.replace("/dashboard/admin/settings");
    else router.replace("/dashboard/staff");
  }, [isPending, session, router]);

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center text-sm text-[#344054]">
      Opening your profile...
    </div>
  );
}