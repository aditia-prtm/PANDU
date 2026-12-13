"use client";

import { useEffect } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

export default function GlobalError({ error, retry }: GlobalErrorProps) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  useEffect(() => {
    console.error("Global error:", digest ?? "unknown");
  }, [digest]);

  return (
    <html lang="id" className={`${plusJakarta.className} h-full antialiased`}>
      <body className="min-h-full bg-[#0C1B33] text-[#EEF1F6]">
        <main className="pandu-canvas flex min-h-screen items-center justify-center px-4 py-12 sm:px-6">
          <section
            aria-labelledby="global-error-heading"
            className="w-full max-w-lg rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-6 text-center shadow-[0_20px_52px_rgba(2,6,14,0.45)] sm:p-8"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#8FB4E3] text-lg font-extrabold text-[#0C1B33]">
              P
            </div>

            <p className="mt-4 text-xs font-semibold tracking-wide text-[#FCA5A5] uppercase">
              Gangguan Sistem
            </p>
            <h1
              id="global-error-heading"
              className="mt-2 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl"
            >
              Aplikasi gagal dimuat
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A8B4C6] sm:text-base">
              Maaf, terjadi gangguan pada tampilan utama Pandu. Silakan muat
              ulang aplikasi untuk mencoba lagi.
            </p>

            {digest ? (
              <p className="mt-4 inline-block rounded-lg border border-[#8FB4E3]/15 bg-[#0C1B33]/70 px-3 py-1.5 font-mono text-xs text-[#A8B4C6]">
                Kode referensi: {digest}
              </p>
            ) : null}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => retry()}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#8FB4E3] px-5 text-sm font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EEF1F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16294A]"
              >
                Muat Ulang Aplikasi
              </button>
              <a
                href="/"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#8FB4E3]/30 bg-[#0C1B33]/80 px-5 text-sm font-semibold text-[#EEF1F6] transition-colors hover:bg-[#1D355E] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB4E3]"
              >
                Buka Halaman Awal
              </a>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
