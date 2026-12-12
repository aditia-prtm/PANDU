import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="rounded-full border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Asisten Beasiswa Berbasis AI
        </span>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Pandu
        </h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">
          Temukan beasiswa yang cocok, rapikan berkas pendaftaran, dan pantau
          tenggat waktu—dengan kendali penuh di tanganmu.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/login" className={buttonVariants({ size: "lg" })}>
            Masuk atau Daftar
          </Link>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Buka Dasbor
          </Link>
        </div>
      </div>
    </main>
  );
}
