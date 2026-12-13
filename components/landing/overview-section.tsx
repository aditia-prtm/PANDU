"use client";

import { motion } from "framer-motion";

const HIGHLIGHTS = [
  {
    step: "01",
    title: "Cocokkan Otomatis",
    description:
      "Pandu menyaring beasiswa yang sesuai dengan IPK, semester, jurusan, dan daerah asal di profilmu.",
  },
  {
    step: "02",
    title: "Berkas Tetap Privat",
    description:
      "KTP, KK, dan transkrip nilai tersimpan aman di akunmu sendiri dan dicek kelengkapannya sebelum tenggat.",
  },
  {
    step: "03",
    title: "Tetap Minta Izinmu",
    description:
      "Draf esai dan paket berkas akhir tidak pernah dikunci atau dikirim tanpa persetujuan langsung darimu.",
  },
] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function OverviewSection() {
  return (
    <section
      id="cara-kerja"
      className="scroll-mt-[84px] px-5 py-16 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="max-w-2xl"
        >
          <p className="text-sm font-bold text-[#8FB4E3]">Cara Kerja</p>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
            Persiapan rutin dibantu otomatis. Keputusan penting tetap milikmu.
          </h2>
        </motion.div>

        <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {HIGHLIGHTS.map((item, index) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.45,
                delay: index * 0.08,
                ease: EASE_OUT,
              }}
              className="border-t border-[#8FB4E3]/25 pt-6"
            >
              <p className="text-sm font-extrabold text-[#8FB4E3]">
                {item.step}
              </p>
              <h3 className="mt-3 text-lg font-bold text-[#EEF1F6]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8793A8] sm:text-base">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
