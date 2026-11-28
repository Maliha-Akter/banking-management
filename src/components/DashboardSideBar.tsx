"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Wallet,
  ClipboardCheck,
  ArrowLeftRight,
  Landmark,
  Settings,
  Send,
  ArrowDownCircle,
  ArrowUpCircle,
  Bell,
  CheckCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { authClient } from "@/app/lib/auth-client";
import { type User } from "@/app/lib/auth";
import { toast } from "react-toastify";
import { ThemeToggleButton } from "@/components/ThemeProvider";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DashboardRole = "admin" | "staff" | "customer";

type FinovaUser = User & {
  role?: DashboardRole | string;
};

interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

const ROLE_MENU: Record<DashboardRole, SidebarNavItem[]> = {
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Customers", href: "/dashboard/admin/customers", icon: <Users className="w-4 h-4" /> },
    { label: "Staff", href: "/dashboard/admin/staff", icon: <UserCog className="w-4 h-4" /> },
    { label: "Accounts", href: "/dashboard/admin/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/admin/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/admin/loans", icon: <Landmark className="w-4 h-4" /> },
    { label: "Settings", href: "/dashboard/admin/settings", icon: <Settings className="w-4 h-4" /> },
  ],
  staff: [
    { label: "Overview", href: "/dashboard/staff", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Customers", href: "/dashboard/staff/customers", icon: <Users className="w-4 h-4" /> },
    { label: "Accounts", href: "/dashboard/staff/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Requests", href: "/dashboard/staff/requests", icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/staff/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/staff/loans", icon: <Landmark className="w-4 h-4" /> },
  ],
  customer: [
    { label: "Overview", href: "/dashboard/customer", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Profile", href: "/dashboard/customer/profile", icon: <Users className="w-4 h-4" /> },
    { label: "My Accounts", href: "/dashboard/customer/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Transfer", href: "/dashboard/customer/transfer", icon: <Send className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/customer/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Deposits", href: "/dashboard/customer/deposits", icon: <ArrowDownCircle className="w-4 h-4" /> },
    { label: "Withdrawals", href: "/dashboard/customer/withdrawals", icon: <ArrowUpCircle className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/customer/loans", icon: <Landmark className="w-4 h-4" /> },
  ],
};

function FinovaMark() {
  return (
    <svg width="28" height="22" viewBox="0 0 32 26" fill="none" aria-hidden="true">
      <path d="M1 2.5C1 1.67 1.67 1 2.5 1H22.5L26 5.5H4.5L1 2.5Z" fill="#5EBFA2" />
      <path d="M4.5 7.5H25.5L29 12H8L4.5 7.5Z" fill="#7AD1B8" />
      <path d="M8 14H28L31 18.5H11L8 14Z" fill="#B5E5D6" />
      <path d="M11 20.5H27.5L30.5 25H14.5C13.2 25 11.9 24.3 11.3 23.1L11 20.5Z" fill="#F2BE42" />
    </svg>
  );
}

function getInitials(name?: string) {
  if (!name) return "FN";
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "FN"
  );
}

export default function DashboardSideBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const { data: session } = authClient.useSession();
  const user = session?.user as FinovaUser | undefined;

  const role: DashboardRole =
    user?.role === "admin" || user?.role === "staff" ? user.role : "customer";

  const navItems = ROLE_MENU[role];

  const loadNotifications = useCallback(async () => {
    if (!session?.user) return;
    try {
      const tokenRes = await authClient.token();
      const token = tokenRes?.data?.token;
      if (!token) return;
      const res = await fetch(`${API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setNotifications(json.data || []);
        setUnreadCount(json.unreadCount || 0);
      }
    } catch {
      // Ignore transient sidebar notification fetch issues
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;

    const syncNotifications = async () => {
      try {
        const tokenRes = await authClient.token();
        const token = tokenRes?.data?.token;
        if (!token || cancelled) return;
        const res = await fetch(`${API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success) {
          setNotifications(json.data || []);
          setUnreadCount(json.unreadCount || 0);
        }
      } catch {
        // Ignore transient sidebar notification fetch issues
      }
    };

    void syncNotifications();
    return () => {
      cancelled = true;
    };
  }, [session?.user, pathname]);

  const handleMarkRead = async (id: string) => {
    try {
      const tokenRes = await authClient.token();
      const token = tokenRes?.data?.token;
      if (!token) return;
      const res = await fetch(`${API_URL}/api/notifications/${id}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        if (id === "all") {
          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
          setUnreadCount(0);
        } else {
          setNotifications((prev) =>
            prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
          );
          setUnreadCount((c) => Math.max(0, c - 1));
        }
      }
    } catch {
      toast.error("Could not update notification status.");
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authClient.signOut();
      toast.success("Signed out successfully.");
      router.push("/auth/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-[#1B2330]/[0.08] dark:border-slate-800 w-64 shrink-0 transition-colors">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1B2330]/[0.07] dark:border-slate-800">
        <Link href="/" className="flex items-center gap-2.5">
          <FinovaMark />
          <span className="text-[19px] font-extrabold tracking-tight text-[#1B2330] dark:text-white">
            Finova
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Open notifications"
            onClick={() => {
              setNotificationsOpen(true);
              void loadNotifications();
            }}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6F3] dark:bg-slate-800 text-[#1B2330] dark:text-slate-100 hover:bg-[#88D8BE]/40 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#3C9E82] dark:text-[#88D8BE]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F2BE42] px-1 text-[10px] font-extrabold text-[#1B2330]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          <span className="text-[11px] font-semibold capitalize px-2 py-0.5 rounded-md bg-[#EFF6F3] dark:bg-emerald-950/60 text-[#3C9E82] dark:text-emerald-300">
            {role === "staff" ? "Staff" : role}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {role === "admin"
            ? "Administration"
            : role === "staff"
              ? "Operations"
              : "Banking"}
        </p>

        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                isActive
                  ? "bg-[#EFF6F3] dark:bg-emerald-950/50 text-[#1B2330] dark:text-emerald-300 font-semibold"
                  : "text-slate-600 dark:text-slate-300 font-medium hover:bg-[#EFF6F3]/50 dark:hover:bg-slate-800/80 hover:text-[#1B2330] dark:hover:text-white"
              }`}
            >
              <span
                className={
                  isActive
                    ? "text-[#3C9E82] dark:text-emerald-400"
                    : "text-slate-400 dark:text-slate-500"
                }
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
              {isActive && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#3C9E82] dark:bg-emerald-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle, Profile & Sign Out */}
      <div className="p-3 border-t border-[#1B2330]/[0.07] dark:border-slate-800 space-y-2">
        <ThemeToggleButton showLabel className="w-full justify-center" />

        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-[#EFF6F3]/70 dark:bg-slate-800/80">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1B2330] dark:bg-[#88D8BE] text-xs font-bold text-[#88D8BE] dark:text-[#1B2330] shrink-0">
            {getInitials(user?.name)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100 truncate">
              {user?.name || "Finova User"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user?.email || ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex items-center gap-2.5 w-full px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" />
          <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:shrink-0">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open Dashboard Menu"
        className="lg:hidden fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#1B2330] dark:bg-[#88D8BE] text-[#88D8BE] dark:text-[#1B2330] shadow-lg cursor-pointer"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#1B2330]/40 dark:bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            {renderSidebarBody()}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Menu"
              className="m-3 flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-[#1B2330] dark:text-slate-100 shadow-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Notifications Modal */}
      {notificationsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2330]/40 dark:bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#1B2330]/[0.08] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-6 py-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#3C9E82] dark:text-emerald-400" />
                <h2 className="text-base font-extrabold text-[#1B2330] dark:text-slate-100">
                  Notifications ({unreadCount} unread)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead("all")}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6F3] dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-[#3C9E82] dark:text-emerald-300 hover:bg-[#88D8BE]/30 dark:hover:bg-emerald-900/60 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close notifications"
                  onClick={() => setNotificationsOpen(false)}
                  className="rounded-lg p-1 text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  No notifications yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => {
                      if (!n.isRead) handleMarkRead(n._id);
                    }}
                    className={`w-full text-left px-6 py-4 transition cursor-pointer ${
                      n.isRead
                        ? "bg-white dark:bg-slate-900"
                        : "bg-[#EFF6F3]/60 dark:bg-emerald-950/35 hover:bg-[#EFF6F3] dark:hover:bg-emerald-950/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#1B2330] dark:text-slate-100">
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#3C9E82] dark:bg-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="mt-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}