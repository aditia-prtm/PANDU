"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function HeroSection() {
  return (
    <section className="flex min-h-[calc(100dvh-2rem)] items-center px-5 pb-12 pt-24 sm:px-8 sm:pt-28 lg:min-h-dvh">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
        className="mx-auto w-full max-w-3xl text-center"
      >
        <h1 className="text-[clamp(2.5rem,5.8vw,4.4rem)] font-extrabold leading-[1.06] tracking-tight text-[#EEF1F6]">
          Cari & urus beasiswa{" "}
          <span className="text-[#8FB4E3]">lebih gampang.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#8793A8] sm:text-xl">
          Temukan beasiswa sesuai profilmu, rapikan berkasnya, dan pantau
          jadwal tutupnya. Keputusan penting tetap di tanganmu.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
            <Link
              href="/login"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#8FB4E3] px-8 text-base font-bold text-[#0C1B33] shadow-[0_10px_28px_rgba(143,180,227,0.22)] transition-colors hover:bg-[#A6C5EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071122] sm:w-auto"
            >
              Mulai Sekarang
            </Link>
          </motion.div>
          <motion.div whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
            <a
              href="#cara-kerja"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#8FB4E3]/30 bg-[#16294A]/55 px-8 text-base font-semibold text-[#EEF1F6] transition-colors hover:border-[#8FB4E3]/60 hover:bg-[#16294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3] sm:w-auto"
            >
              Lihat Cara Kerja
            </a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
