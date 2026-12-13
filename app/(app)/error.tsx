"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { PanduMascot } from "@/components/pandu-mascot";

interface AppErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppError({ error, reset }: AppErrorProps) {
  useEffect(() => {
    // Log only non-sensitive digest/message
    console.error("App route error:", error.digest ?? "unknown");
  }, [error]);

  return (
    <div className="py-8">
      <div className="mx-auto max-w-lg space-y-4">
        <PanduMascot
          mood="panic"
          title="Terjadi Kendala Saat Memuat Halaman"
          description="Tenang, datamu tetap aman. Coba muat ulang halaman atau kembali ke dasbor."
        />
        <div className="flex justify-center gap-3">
          <Button onClick={reset} className="rounded-full">
            Coba Lagi
          </Button>
          <Link
            href="/dashboard"
            className={buttonVariants({
              variant: "outline",
              className: "rounded-full",
            })}
          >
            Kembali ke Dasbor
          </Link>
        </div>
      </div>
    </div>
  );
}
