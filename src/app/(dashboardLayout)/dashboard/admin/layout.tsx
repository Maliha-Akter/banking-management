import React from "react";
import RoleGuard from "@/components/RoleGuard";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard roles={["admin"]}>{children}</RoleGuard>;
}