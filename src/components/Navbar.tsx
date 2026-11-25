"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  Users,
  Wallet,
  ArrowLeftRight,
  Landmark,
  Bell,
  ChevronDown,
  Check,
  Settings,
} from "lucide-react";
import { toast } from "react-toastify";
import { authClient } from "@/app/lib/auth-client";
import { getDashboardPath, normalizeRole } from "@/lib/navigation";
import { ThemeToggleButton } from "@/components/ThemeProvider";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type NavbarRole = "guest" | "customer" | "staff" | "admin";

export interface NavLink {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  time?: string;
  createdAt?: string;
  isRead: boolean;
}

export interface NavbarUser {
  name?: string;
  email?: string;
  image?: string | null;
  role?: Exclude<NavbarRole, "guest"> | string;
}

interface NavbarProps {
  user?: NavbarUser | null;
  activeHref?: string;
  onNavigate?: (href: string) => void;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
  onLogout?: () => void | Promise<void>;
  notifications?: NotificationItem[];
  onMarkAllRead?: () => void;
}

/** Geometric wing logo mark inspired by the mint-to-gold fintech reference. */
export function FinovaLogoMark({ className = "" }: { className?: string }) {
  return (
    <svg
      width="32"
      height="26"
      viewBox="0 0 32 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${className}`}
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

function getInitials(name?: string) {
  if (!name) return "FN";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function formatNotifTime(item: NotificationItem): string {
  if (item.time) return item.time;
  if (!item.createdAt) return "Recent";
  const date = new Date(item.createdAt);
  if (Number.isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function subscribeHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("finova-hashchange", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("finova-hashchange", callback);
  };
}

export default function Navbar({
  user: propUser,
  activeHref,
  onNavigate,
  onLoginClick,
  onRegisterClick,
  onLogout,
  notifications: propNotifications,
  onMarkAllRead: propOnMarkAllRead,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = authClient.useSession();

  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [fetchedNotifs, setFetchedNotifs] = useState<NotificationItem[]>([]);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const rawHash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash || "",
    () => ""
  );
  const activeHash = pathname === "/" ? rawHash : "";

  const baseHref = activeHref ?? pathname ?? "/";
  const currentHref =
    baseHref === "/" && activeHash ? `/${activeHash}` : baseHref;

  const resolvedUser =
    propUser !== undefined ? propUser : ((session?.user as NavbarUser | undefined) ?? null);
  const isLoggedIn = Boolean(resolvedUser);
  const role = resolvedUser ? normalizeRole(resolvedUser.role) : "guest";

  useEffect(() => {
    if (!isLoggedIn || propNotifications !== undefined) return;
    let cancelled = false;

    const loadNotifications = async () => {
      try {
        const tokenRes = await authClient.token();
        const jwt = tokenRes?.data?.token;
        if (!jwt || cancelled) return;

        const res = await fetch(`${API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${jwt}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (!cancelled && Array.isArray(json?.data)) {
          setFetchedNotifs(json.data);
        }
      } catch {
        // Silent background refresh failure
      }
    };

    void loadNotifications();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, propNotifications]);

  const notifications = propNotifications ?? fetchedNotifs;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = async () => {
    if (typeof propOnMarkAllRead === "function") {
      propOnMarkAllRead();
      return;
    }
    try {
      const tokenRes = await authClient.token();
      const jwt = tokenRes?.data?.token;
      if (!jwt) return;
      await fetch(`${API_URL}/api/notifications/all/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${jwt}` },
      });
      setFetchedNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      toast.error("Could not mark notifications as read.");
    }
  };

  const handleNavigate = (href: string) => {
    if (typeof onNavigate === "function") {
      onNavigate(href);
      return;
    }

    if (href.startsWith("/#")) {
      const targetId = href.slice(2);
      if (pathname === "/") {
        window.history.replaceState(null, "", href);
        window.dispatchEvent(new Event("finova-hashchange"));
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
        return;
      }
      router.push(href);
      return;
    }

    if (href === "/" && pathname === "/") {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new Event("finova-hashchange"));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    router.push(href);
  };

  const handleLoginClick = () => {
    if (typeof onLoginClick === "function") {
      onLoginClick();
      return;
    }
    router.push("/auth/login");
  };

  const handleRegisterClick = () => {
    if (typeof onRegisterClick === "function") {
      onRegisterClick();
      return;
    }
    router.push("/auth/register");
  };

  const handleLogout = async () => {
    setIsProfileOpen(false);
    setIsOpen(false);

    if (typeof onLogout === "function") {
      await onLogout();
      return;
    }

    setIsLoggingOut(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            setFetchedNotifs([]);
            toast.success("Logged out successfully!");
            router.push("/");
            router.refresh();
          },
        },
      });
    } catch {
      toast.error("Failed to log out cleanly.");
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setIsNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(target) && !target.closest(".hamburger-btn")) {
        setIsOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsProfileOpen(false);
        setIsNotifOpen(false);
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const guestLinks: NavLink[] = [
    { label: "Home", href: "/" },
    { label: "Explore", href: "/#services" },
    { label: "Accounts", href: "/#accounts" },
    { label: "Services", href: "/services" },
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const customerLinks: NavLink[] = [
    { label: "Home", href: "/" },
    { label: "My Accounts", href: "/dashboard/customer/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Transfer", href: "/dashboard/customer/transfer", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/customer/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/customer/loans", icon: <Landmark className="w-4 h-4" /> },
  ];

  const staffLinks: NavLink[] = [
    { label: "Dashboard", href: "/dashboard/staff", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Customers", href: "/dashboard/staff/customers", icon: <Users className="w-4 h-4" /> },
    { label: "Accounts", href: "/dashboard/staff/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/staff/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/staff/loans", icon: <Landmark className="w-4 h-4" /> },
  ];

  const adminLinks: NavLink[] = [
    { label: "Dashboard", href: "/dashboard/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Customers", href: "/dashboard/admin/customers", icon: <Users className="w-4 h-4" /> },
    { label: "Accounts", href: "/dashboard/admin/accounts", icon: <Wallet className="w-4 h-4" /> },
    { label: "Transactions", href: "/dashboard/admin/transactions", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { label: "Loans", href: "/dashboard/admin/loans", icon: <Landmark className="w-4 h-4" /> },
  ];

  const activeLinks =
    role === "guest"
      ? guestLinks
      : role === "admin"
        ? adminLinks
        : role === "staff"
          ? staffLinks
          : customerLinks;

  const isLinkActive = (linkHref: string) => {
    if (linkHref === "/#accounts" && pathname.startsWith("/accounts/")) {
      return true;
    }
    return currentHref === linkHref;
  };

  const dashboardHref = getDashboardPath(role);
  const profileHref =
    role === "customer"
      ? "/dashboard/customer/profile"
      : role === "admin"
        ? "/dashboard/admin/settings"
        : "/dashboard/staff";

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#EFF6F3]/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-[#102A43]/[0.08] dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
          {/* Brand Logo */}
          <Link
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate("/");
            }}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78] rounded-lg"
          >
            <FinovaLogoMark />
            <span className="text-[20px] font-extrabold tracking-tight text-[#102A43] dark:text-white">
              Finova
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-6">
            {activeLinks.map((link) => {
              const isActive = isLinkActive(link.href);
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => handleNavigate(link.href)}
                  className={`relative inline-flex items-center gap-1.5 py-2 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78] rounded-md ${
                    isActive
                      ? "text-[#102A43] dark:text-white font-semibold"
                      : "text-[#344054] dark:text-slate-300 font-medium hover:text-[#102A43] dark:hover:text-white"
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#1D8A78] dark:bg-[#88D8BE]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />

            {isLoggingOut ? (
              <div className="flex items-center justify-center h-10 w-10">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#5EBFA2] border-t-[#102A43] dark:border-t-[#88D8BE]" />
              </div>
            ) : isLoggedIn && resolvedUser ? (
              <>
                {/* Notification Bell & Dropdown */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen((v) => !v);
                      setIsProfileOpen(false);
                    }}
                    aria-label="Notifications"
                    className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#102A43]/80 dark:text-slate-200 hover:text-[#102A43] dark:hover:text-white hover:bg-[#102A43]/[0.06] dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78]"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F2B84B] px-1 text-[10px] font-bold text-[#102A43] tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {isNotifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-slate-900 shadow-lg ring-1 ring-[#102A43]/[0.08] dark:ring-slate-800 overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-sm font-semibold text-[#102A43] dark:text-slate-100">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D8A78] dark:text-[#88D8BE] hover:text-[#102A43] dark:hover:text-white transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((item) => (
                            <div
                              key={item._id}
                              className={`px-4 py-3 transition-colors ${
                                item.isRead
                                  ? "bg-white dark:bg-slate-900"
                                  : "bg-[#EAF5F1]/60 dark:bg-emerald-950/35"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-[#102A43] dark:text-slate-100">
                                  {item.title}
                                </p>
                                <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                                  {formatNotifTime(item)}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#344054] dark:text-slate-300 leading-relaxed">
                                {item.message}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Menu */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen((v) => !v);
                      setIsNotifOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 hover:bg-[#102A43]/[0.05] dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78]"
                  >
                    {resolvedUser.image ? (
                      <Image
                        src={resolvedUser.image}
                        alt={resolvedUser.name || "User profile"}
                        width={32}
                        height={32}
                        unoptimized
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-[#102A43]/15 dark:ring-slate-700"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#102A43] dark:bg-[#88D8BE] text-xs font-bold text-[#88D8BE] dark:text-[#102A43]">
                        {getInitials(resolvedUser.name)}
                      </span>
                    )}
                    <span className="hidden sm:inline text-sm font-medium text-[#102A43] dark:text-slate-100 whitespace-nowrap">
                      {resolvedUser.name?.split(" ")[0] || "Account"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#102A43]/60 dark:text-slate-400" />
                  </button>

                  {isProfileOpen && (
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 shadow-lg ring-1 ring-[#102A43]/[0.08] dark:ring-slate-800 py-1.5 z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-sm font-semibold text-[#102A43] dark:text-slate-100 truncate">
                          {resolvedUser.name || "Finova User"}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {resolvedUser.email}
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-[#1D8A78] dark:text-[#88D8BE] capitalize">
                          {role === "staff" ? "Bank Staff" : role}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          handleNavigate(dashboardHref);
                          setIsProfileOpen(false);
                        }}
                        className="flex items-center w-full px-4 py-2.5 text-sm text-[#102A43] dark:text-slate-100 hover:bg-[#EAF5F1]/70 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4 mr-2.5 text-slate-500 dark:text-slate-400" />
                        My Dashboard
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          handleNavigate(profileHref);
                          setIsProfileOpen(false);
                        }}
                        className="flex items-center w-full px-4 py-2.5 text-sm text-[#102A43] dark:text-slate-100 hover:bg-[#EAF5F1]/70 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
                      >
                        {role === "admin" ? (
                          <Settings className="w-4 h-4 mr-2.5 text-slate-500 dark:text-slate-400" />
                        ) : (
                          <UserIcon className="w-4 h-4 mr-2.5 text-slate-500 dark:text-slate-400" />
                        )}
                        {role === "customer"
                          ? "My Profile"
                          : role === "admin"
                            ? "Settings"
                            : "Staff Profile"}
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-medium transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 mr-2.5" />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="hidden lg:flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLoginClick}
                  className="px-5 py-2 rounded-lg border border-[#102A43]/20 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F5F7FA] dark:hover:bg-slate-800 text-sm font-semibold text-[#102A43] dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D8A78]"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={handleRegisterClick}
                  className="px-5 py-2 rounded-lg bg-[#1D8A78] hover:bg-[#177263] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43]"
                >
                  Open an Account
                </button>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              className="hamburger-btn lg:hidden flex h-11 w-11 items-center justify-center rounded-xl text-[#102A43] dark:text-slate-100 hover:bg-[#102A43]/[0.06] dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div
          ref={menuRef}
          className="lg:hidden bg-white dark:bg-slate-900 border-t border-[#102A43]/[0.08] dark:border-slate-800 px-4 py-3 space-y-1 shadow-md"
        >
          {activeLinks.map((link) => {
            const isActive = isLinkActive(link.href);
            return (
              <button
                key={link.label}
                type="button"
                onClick={() => {
                  handleNavigate(link.href);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2.5 w-full min-h-[44px] px-3.5 rounded-xl text-sm transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#EAF5F1] dark:bg-emerald-950/50 text-[#102A43] dark:text-emerald-300 font-semibold"
                    : "text-[#344054] dark:text-slate-300 font-medium hover:bg-[#F5F7FA] dark:hover:bg-slate-800 hover:text-[#102A43] dark:hover:text-white"
                }`}
              >
                {link.icon}
                {link.label}
              </button>
            );
          })}

          {!isLoggedIn && (
            <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  handleLoginClick();
                }}
                className="w-full min-h-[44px] rounded-lg border border-[#102A43]/20 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-[#102A43] dark:text-slate-100 transition-colors cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  handleRegisterClick();
                }}
                className="w-full min-h-[44px] rounded-lg bg-[#1D8A78] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}