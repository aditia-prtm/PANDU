"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Briefcase,
  ChevronDown,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const primaryNavItems = [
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
  ];

  const initial = displayName.trim().charAt(0).toUpperCase() || "P";

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-3 z-30 px-4 sm:top-4 sm:px-6">
        <div className="pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 rounded-2xl border border-[#8FB4E3]/18 bg-[#0C1B33]/86 px-3.5 shadow-[0_14px_38px_rgba(2,6,14,0.52)] backdrop-blur-md sm:h-[58px] sm:px-4">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#EEF1F6]"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#8FB4E3] text-sm font-extrabold text-[#0C1B33]">
              P
            </span>
            <span>Pandu</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 md:flex"
          >
            {primaryNavItems.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors",
                    active
                      ? "text-[#0C1B33]"
                      : "text-[#8793A8] hover:bg-[#16294A] hover:text-[#EEF1F6]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="app-nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl bg-[#8FB4E3]"
                    />
                  )}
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

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/notifications"
              aria-label="Notifikasi & Pengingat"
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border transition-colors",
                pathname === "/notifications"
                  ? "border-[#8FB4E3] bg-[#8FB4E3] text-[#0C1B33]"
                  : "border-[#8FB4E3]/20 bg-[#16294A]/70 text-[#8793A8] hover:text-[#EEF1F6]"
              )}
            >
              <Bell className="size-4" aria-hidden="true" />
            </Link>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-9 items-center gap-2 rounded-xl border border-[#8FB4E3]/20 bg-[#16294A]/80 px-2.5 text-sm font-semibold text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/45 hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
              >
                <span className="flex size-6 items-center justify-center rounded-lg bg-[#8FB4E3] text-xs font-extrabold text-[#0C1B33]">
                  {initial}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">
                  {displayName}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-[#8793A8] transition-transform duration-200",
                    menuOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-1.5 shadow-[0_18px_44px_rgba(2,6,14,0.6)]"
                  >
                    <div className="border-b border-[#8FB4E3]/15 px-3 py-2">
                      <p className="truncate text-xs font-bold text-[#EEF1F6]">
                        {displayName}
                      </p>
                      {isAdmin && (
                        <Badge variant="secondary" className="mt-1 text-[10px]">
                          Admin
                        </Badge>
                      )}
                    </div>

                    <div className="py-1">
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#EEF1F6] transition-colors hover:bg-[#0C1B33]/70"
                      >
                        <User className="size-4 text-[#8FB4E3]" aria-hidden="true" />
                        <span>Profil Saya</span>
                      </Link>

                      <Link
                        href="/history"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#EEF1F6] transition-colors hover:bg-[#0C1B33]/70"
                      >
                        <History className="size-4 text-[#8FB4E3]" aria-hidden="true" />
                        <span>Riwayat & Audit Log</span>
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin/scholarships"
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#EEF1F6] transition-colors hover:bg-[#0C1B33]/70"
                        >
                          <ShieldCheck
                            className="size-4 text-[#8FB4E3]"
                            aria-hidden="true"
                          />
                          <span>Panel Admin</span>
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-[#8FB4E3]/15 pt-1">
                      <form action={signOutAction}>
                        <button
                          type="submit"
                          role="menuitem"
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/15"
                        >
                          <LogOut className="size-4" aria-hidden="true" />
                          <span>Keluar</span>
                        </button>
                      </form>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Floating Pill Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed bottom-4 left-1/2 z-40 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border border-[#8FB4E3]/25 bg-[#16294A]/95 p-1.5 shadow-[0_14px_38px_rgba(2,6,14,0.65)] backdrop-blur-md md:hidden"
      >
        {primaryNavItems.map((item) => {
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
