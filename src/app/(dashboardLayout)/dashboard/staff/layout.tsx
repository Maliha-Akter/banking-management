import React from "react";
import RoleGuard from "@/components/RoleGuard";

export default function StaffDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard roles={["staff"]}>{children}</RoleGuard>;
}