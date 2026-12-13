"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
      {/* Top Bar (Desktop full nav, Mobile compact header) */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-8">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 text-lg font-bold tracking-tight"
            >
              <span className="flex size-8 items-center justify-center rounded-xl bg-orange-500 text-sm font-bold text-white shadow-xs">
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
                      "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-zinc-900 text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{item.label}</span>
                    {item.badge > 0 && (
                      <span className="rounded-full bg-orange-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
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
                "flex size-9 items-center justify-center rounded-full border transition-colors",
                pathname === "/history"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <History className="size-4" />
            </Link>

            <Link
              href="/notifications"
              aria-label="Notifikasi & Pengingat"
              className={cn(
                "flex size-9 items-center justify-center rounded-full border transition-colors",
                pathname === "/notifications"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              <Bell className="size-4" />
            </Link>

            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-700">
                {initial}
              </div>
              <span className="max-w-[160px] truncate text-sm font-medium">
                {displayName}
              </span>
              {isAdmin && <Badge variant="secondary">Admin</Badge>}
            </div>

            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="rounded-full"
              >
                <LogOut className="size-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Floating Pill Bottom Navigation */}
      <nav
        aria-label="Navigasi utama"
        className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-border/80 bg-white/95 p-1.5 shadow-xl backdrop-blur-md md:hidden"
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
                "relative flex min-w-[58px] flex-col items-center justify-center gap-0.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors",
                active
                  ? "bg-orange-50 text-orange-600"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-1 right-2 size-2 rounded-full bg-orange-500" />
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
