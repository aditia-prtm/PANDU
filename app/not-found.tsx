import type { Metadata } from "next";
import Link from "next/link";
import { PanduMascot } from "@/components/pandu-mascot";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
  description: "Tautan yang kamu buka tidak tersedia atau sudah dipindahkan.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="pandu-canvas flex min-h-screen flex-col text-[#EEF1F6]">
      <header className="px-4 pt-5 sm:px-6">
        <div className="mx-auto max-w-4xl">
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
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <section
          aria-labelledby="not-found-heading"
          className="w-full max-w-lg rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A]/90 p-6 shadow-[0_20px_52px_rgba(2,6,14,0.45)] sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <PanduMascot mood="empty" compact />

            <p className="mt-4 text-xs font-semibold tracking-wider text-[#8FB4E3] uppercase">
              404
            </p>
            <h1
              id="not-found-heading"
              className="mt-2 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl"
            >
              Halaman tidak ditemukan
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A8B4C6] sm:text-base">
              Tautan yang kamu buka tidak tersedia atau mungkin sudah
              dipindahkan. Kamu bisa kembali ke beranda atau lihat daftar
              beasiswa yang tersedia.
            </p>

            <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#8FB4E3] px-5 text-sm font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16294A]"
              >
                Kembali ke Beranda
              </Link>
              <Link
                href="/scholarships"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#8FB4E3]/30 bg-[#0C1B33]/80 px-5 text-sm font-semibold text-[#EEF1F6] transition-colors hover:bg-[#1D355E] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
              >
                Lihat Daftar Beasiswa
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
