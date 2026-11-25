import React from "react";
import RoleGuard from "@/components/RoleGuard";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard roles={["customer"]}>{children}</RoleGuard>;
}