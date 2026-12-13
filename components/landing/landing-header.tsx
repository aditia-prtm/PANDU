"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#persiapan", label: "Persiapan" },
  { href: "#mulai", label: "Mulai" },
] as const;

export function LandingHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 px-4 sm:top-4 sm:px-6">
      <div className="pointer-events-auto relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-[#8FB4E3]/18 bg-[#0C1B33]/78 shadow-[0_14px_38px_rgba(2,6,14,0.52)] backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-[58px] sm:px-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-xl px-1.5 text-lg font-extrabold tracking-tight text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
          >
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-lg bg-[#8FB4E3] text-sm font-extrabold text-[#0C1B33]"
            >
              P
            </span>
            <span>Pandu</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-10 items-center rounded-xl px-3.5 text-sm font-semibold text-[#8793A8] transition-colors hover:bg-[#16294A] hover:text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-xl px-3.5 text-sm font-semibold text-[#EEF1F6] transition-colors hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
            >
              Masuk
            </Link>
            <motion.div whileTap={{ scale: 0.97 }}>
              <Link
                href="/dashboard"
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#8FB4E3] px-4 text-sm font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C1B33]"
              >
                Buka Dasbor
              </Link>
            </motion.div>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-landing-menu"
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-[#8FB4E3]/25 bg-[#16294A]/70 px-3 text-sm font-semibold text-[#EEF1F6] transition-colors hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3] md:hidden"
          >
            {mobileOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#8FB4E3]/80"
          style={{ scaleX }}
        />
      </div>

      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            id="mobile-landing-menu"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto mx-auto mt-2 max-w-4xl rounded-2xl border border-[#8FB4E3]/20 bg-[#0C1B33]/95 p-3 shadow-[0_18px_40px_rgba(2,6,14,0.6)] backdrop-blur-md md:hidden"
          >
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-12 items-center rounded-xl px-3.5 text-base font-semibold text-[#EEF1F6] hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-[#8FB4E3]/15 pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#8FB4E3]/25 bg-[#16294A]/70 px-4 text-base font-semibold text-[#EEF1F6] hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
                >
                  Masuk atau Daftar
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#8FB4E3] px-4 text-base font-bold text-[#0C1B33] hover:bg-[#A6C5EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6]"
                >
                  Buka Dasbor
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
