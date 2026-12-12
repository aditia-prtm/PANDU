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
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <div className="mb-6 text-center">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          Pandu
        </Link>
        <p className="mt-1 text-sm text-muted-foreground">
          Asisten Beasiswa Cerdas
        </p>
      </div>
      <Suspense fallback={<div className="h-96 w-full max-w-md rounded-xl border bg-card" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
