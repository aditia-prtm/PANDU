import { Suspense } from "react";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialError =
    params.error === "pkce_missing"
      ? "Tautan verifikasi dibuka di browser/sesi yang berbeda. Jika akun sudah terverifikasi, silakan langsung masuk dengan email dan kata sandi Anda."
      : params.error === "auth_callback_failed"
        ? "Verifikasi email gagal atau tautan sudah kedaluwarsa. Silakan coba masuk atau daftar lagi."
        : undefined;

  return <AuthForm nextPath={params.next} initialError={initialError} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-orange-50/70 via-background to-background px-4 py-12">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-2xl font-bold tracking-tight"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-orange-500 text-base font-bold text-white shadow-xs">
            P
          </span>
          <span>Pandu</span>
        </Link>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Asisten Beasiswa Cerdas
        </p>
      </div>
      <Suspense fallback={<div className="h-96 w-full max-w-md rounded-xl border bg-card" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
