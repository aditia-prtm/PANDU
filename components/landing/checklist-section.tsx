"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";

const PROFILE_ITEMS = [
  "Kampus, jurusan, dan semester aktif",
  "IPK terbaru sesuai transkrip",
  "Daerah asal & data pendukung",
  "Daftar prestasi atau organisasi",
] as const;

const DOCUMENT_ITEMS = [
  "Kartu Tanda Penduduk (KTP)",
  "Kartu Keluarga (KK)",
  "Transkrip nilai terbaru (PDF)",
  "Draf esai atau surat motivasi",
] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function ChecklistSection() {
  return (
    <section
      id="persiapan"
      className="scroll-mt-[84px] px-5 py-14 sm:px-8 sm:py-20"
    >
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="lg:col-span-5"
        >
          <p className="text-sm font-bold text-[#8FB4E3]">Yang Perlu Disiapkan</p>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
            Isi profil dan berkas sekali, pakai untuk banyak beasiswa.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#8793A8] sm:text-base">
            Semua berkas yang kamu unggah disimpan rapi di akunmu, jadi tidak
            perlu mencari ulang file setiap kali ada pendaftaran baru.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
          className="grid gap-6 rounded-3xl border border-[#8FB4E3]/18 bg-[#16294A]/55 p-6 backdrop-blur-sm sm:grid-cols-2 sm:p-8 lg:col-span-7"
        >
          <div>
            <h3 className="text-base font-bold text-[#EEF1F6]">
              Data Profil Kuliah
            </h3>
            <ul className="mt-4 space-y-3">
              {PROFILE_ITEMS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[#8793A8]"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-[#8FB4E3]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#8FB4E3]/15 pt-6 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <h3 className="text-base font-bold text-[#EEF1F6]">
              Berkas Pendukung
            </h3>
            <ul className="mt-4 space-y-3">
              {DOCUMENT_ITEMS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[#8793A8]"
                >
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-[#8FB4E3]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
