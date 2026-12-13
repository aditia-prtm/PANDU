"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  Briefcase,
  FileText,
  GraduationCap,
  History,
  Home,
  Inbox,
  LogOut,
  ShieldCheck,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AppNavProps {
  displayName: string;
  isAdmin: boolean;
  pendingApprovalsCount?: number;
  signOutAction: () => Promise<void>;
}

export function AppNav({
  displayName,
  isAdmin,
  pendingApprovalsCount = 0,
  signOutAction,
}: AppNavProps) {
  const pathname = usePathname();

  const navItems = [
    { href: "/dashboard", label: "Dasbor", icon: Home, badge: 0 },
    { href: "/scholarships", label: "Beasiswa", icon: GraduationCap, badge: 0 },
    { href: "/applications", label: "Pengajuan", icon: Briefcase, badge: 0 },
    { href: "/documents", label: "Berkas", icon: FileText, badge: 0 },
    {
      href: "/approvals",
      label: "Persetujuan",
      icon: Inbox,
      badge: pendingApprovalsCount,
    },
    { href: "/profile", label: "Profil", icon: User, badge: 0 },
    ...(isAdmin
      ? [
          {
            href: "/admin/scholarships",
            label: "Admin",
            icon: ShieldCheck,
            badge: 0,
          },
        ]
      : []),
  ];

  const initial = displayName.trim().charAt(0).toUpperCase() || "P";

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#8FB4E3]/18 bg-[#0C1B33]/84 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#EEF1F6]"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-[#8FB4E3] text-sm font-extrabold text-[#0C1B33]">
                P
              </span>
              <span>Pandu</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors",
                      active
                        ? "text-[#0C1B33]"
                        : "text-[#8793A8] hover:bg-[#16294A] hover:text-[#EEF1F6]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="app-nav-active-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#8FB4E3]"
                      />
                    )}
                    <Icon className="relative z-10 size-4" aria-hidden="true" />
                    <span className="relative z-10">{item.label}</span>
                    {item.badge > 0 && (
                      <span
                        className={cn(
                          "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          active
                            ? "bg-[#0C1B33] text-[#EEF1F6]"
                            : "bg-[#8FB4E3] text-[#0C1B33]"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/history"
              aria-label="Riwayat & Audit Log"
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border transition-colors",
                pathname === "/history"
                  ? "border-[#8FB4E3] bg-[#8FB4E3] text-[#0C1B33]"
                  : "border-[#8FB4E3]/25 bg-[#16294A] text-[#8793A8] hover:text-[#EEF1F6]"
              )}
            >
              <History className="size-4" aria-hidden="true" />
            </Link>

            <Link
              href="/notifications"
              aria-label="Notifikasi & Pengingat"
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border transition-colors",
                pathname === "/notifications"
                  ? "border-[#8FB4E3] bg-[#8FB4E3] text-[#0C1B33]"
                  : "border-[#8FB4E3]/25 bg-[#16294A] text-[#8793A8] hover:text-[#EEF1F6]"
              )}
            >
              <Bell className="size-4" aria-hidden="true" />
            </Link>

            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="flex size-8 items-center justify-center rounded-xl bg-[#16294A] text-xs font-bold text-[#8FB4E3] ring-1 ring-[#8FB4E3]/25">
                {initial}
              </div>
              <span className="max-w-[140px] truncate text-sm font-medium text-[#EEF1F6]">
                {displayName}
              </span>
              {isAdmin && <Badge variant="secondary">Admin</Badge>}
            </div>

            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="rounded-xl border-[#8FB4E3]/25 bg-[#16294A] text-[#EEF1F6] hover:bg-[#1D355E]"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Floating Pill Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border border-[#8FB4E3]/25 bg-[#16294A]/95 p-1.5 shadow-[0_14px_38px_rgba(2,6,14,0.65)] backdrop-blur-md md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                active
                  ? "bg-[#8FB4E3] text-[#0C1B33]"
                  : "text-[#8793A8] hover:text-[#EEF1F6]"
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={cn(
                    "absolute top-1 right-2 size-2 rounded-full",
                    active ? "bg-[#0C1B33]" : "bg-[#8FB4E3]"
                  )}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
