import React, { Suspense } from "react";
import { requireRole } from "@/app/lib/security/session";

type AllowedRole = "admin" | "staff" | "customer";

interface RoleGuardProps {
  roles: AllowedRole[];
  children: React.ReactNode;
}

async function AsyncRoleCheck({ roles, children }: RoleGuardProps) {
  await requireRole(roles);
  return <>{children}</>;
}

function GuardFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#1B2330]/[0.08] bg-white px-8 py-6 shadow-xs">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#88D8BE]/40 border-t-[#3C9E82]" />
        <p className="text-xs font-semibold text-slate-500">
          Verifying banking session...
        </p>
      </div>
    </div>
  );
}

export default function RoleGuard({ roles, children }: RoleGuardProps) {
  return (
    <Suspense fallback={<GuardFallback />}>
      <AsyncRoleCheck roles={roles}>{children}</AsyncRoleCheck>
    </Suspense>
  );
}