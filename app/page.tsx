import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78] via-[#FFAE5E] to-[#FF9B42] p-7 text-zinc-950 shadow-sm sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1 text-xs font-semibold text-zinc-900">
            <Sparkles className="size-3.5 text-orange-600" />
            Asisten Beasiswa Berbasis AI
          </div>

          <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
            Pandu
          </h1>
          <p className="mt-3 max-w-xl text-base text-zinc-900/85 sm:text-lg">
            Temukan beasiswa yang cocok, rapikan berkas pendaftaran, dan pantau
            tenggat waktu—dengan kendali penuh di tanganmu.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className={buttonVariants({
                size: "lg",
                className:
                  "rounded-full bg-zinc-900 px-6 text-white hover:bg-zinc-800",
              })}
            >
              Masuk atau Daftar
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/dashboard"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className:
                  "rounded-full border-zinc-900/20 bg-white/85 px-6 text-zinc-900 hover:bg-white",
              })}
            >
              Buka Dasbor
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5">
            <CheckCircle2 className="size-5 text-orange-500" />
            <h2 className="mt-3 text-sm font-bold">Syarat Terstruktur</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Saring beasiswa berdasarkan IPK, semester, dan daerah asal secara
              akurat.
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <ShieldCheck className="size-5 text-orange-500" />
            <h2 className="mt-3 text-sm font-bold">Persetujuan Manusia</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Aksi penting tidak pernah dijalankan otomatis tanpa izin eksplisit
              darimu.
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <Sparkles className="size-5 text-orange-500" />
            <h2 className="mt-3 text-sm font-bold">Sumber Resmi Terverifikasi</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Setiap beasiswa dilengkapi tautan resmi dan tanggal verifikasi
              terbaru.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
