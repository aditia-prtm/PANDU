"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { PanduMascot } from "@/components/pandu-mascot";

interface AppErrorProps {
  error: unknown;
  retry: () => void;
}

export default function AppError({ error, retry }: AppErrorProps) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  useEffect(() => {
    // Log only non-sensitive digest identifier
    console.error("App route error:", digest ?? "unknown");
  }, [digest]);

  return (
    <div className="py-8 sm:py-12">
      <section
        aria-labelledby="app-error-heading"
        className="mx-auto max-w-lg rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A]/90 p-6 text-center shadow-[0_20px_52px_rgba(2,6,14,0.45)] sm:p-8"
      >
        <div className="flex flex-col items-center">
          <PanduMascot mood="panic" compact />

          <p className="mt-4 text-xs font-semibold tracking-wide text-[#FCA5A5] uppercase">
            Gangguan Sementara
          </p>
          <h1
            id="app-error-heading"
            className="mt-2 text-xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-2xl"
          >
            Halaman dasbor gagal dimuat
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#A8B4C6]">
            Tenang, data dan berkas beasiswamu tetap aman. Coba muat ulang
            halaman atau kembali ke dasbor utama.
          </p>

          {digest ? (
            <p className="mt-4 rounded-lg border border-[#8FB4E3]/15 bg-[#0C1B33]/70 px-3 py-1.5 font-mono text-xs text-[#A8B4C6]">
              Kode referensi: {digest}
            </p>
          ) : null}

          <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              type="button"
              onClick={() => retry()}
              className="min-h-11 rounded-xl px-5 font-bold"
            >
              Muat Ulang Halaman
            </Button>
            <Link
              href="/dashboard"
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 rounded-xl px-5 font-semibold",
              })}
            >
              Kembali ke Dasbor
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
