"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { PanduMascot } from "@/components/pandu-mascot";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function LandingFooter() {
  return (
    <footer
      id="mulai"
      className="scroll-mt-[84px] px-5 pb-14 pt-12 sm:px-8 sm:pb-16 sm:pt-16"
    >
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#8FB4E3]/20 bg-gradient-to-b from-[#16294A]/90 to-[#0C1B33]/90 p-7 text-[#EEF1F6] shadow-[0_20px_52px_rgba(2,6,14,0.45)] sm:flex-row sm:items-center sm:p-10"
        >
          <div className="flex min-w-0 flex-1 flex-col items-start gap-4 sm:flex-row sm:items-center">
            <motion.div
              whileHover={{ scale: 1.05, rotate: -3 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="shrink-0"
            >
              <PanduMascot mood="happy" compact />
            </motion.div>
            <div className="min-w-0">
              <h2 className="text-xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-2xl">
                Siap mulai menyiapkan berkas beasiswamu?
              </h2>
              <p className="mt-1.5 text-sm font-medium text-[#8793A8] sm:text-base">
                Isi profil kuliahmu sekali, unggah berkas wajib, dan pantau
                semua jadwal dari satu tempat.
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
            <motion.div whileTap={{ scale: 0.98 }} className="shrink-0">
              <Link
                href="/login"
                className="inline-flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl bg-[#8FB4E3] px-6 text-base font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C1B33] sm:w-auto"
              >
                Buat Akun
              </Link>
            </motion.div>
            <Link
              href="/scholarships"
              className="inline-flex min-h-12 w-full shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-[#8FB4E3]/30 bg-[#0C1B33]/80 px-6 text-base font-semibold text-[#EEF1F6] transition-colors hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3] sm:w-auto"
            >
              Lihat Beasiswa
            </Link>
          </div>
        </motion.div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#8FB4E3]/15 pt-6 text-sm text-[#8793A8] sm:flex-row sm:items-center">
          <p className="font-semibold text-[#EEF1F6]">
            Pandu: Asisten Persiapan Beasiswa Mahasiswa Indonesia
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center font-medium hover:text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
            >
              Dasbor
            </Link>
            <Link
              href="/approvals"
              className="inline-flex min-h-11 items-center font-medium hover:text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
            >
              Persetujuan
            </Link>
            <Link
              href="/documents"
              className="inline-flex min-h-11 items-center font-medium hover:text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
            >
              Berkas
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center font-medium hover:text-[#EEF1F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
            >
              Masuk
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
