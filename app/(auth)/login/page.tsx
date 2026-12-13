import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { MotionProvider } from "@/components/landing/motion-provider";

export const metadata: Metadata = {
  title: "Masuk & Daftar",
  description:
    "Masuk atau buat akun Pandu untuk mencocokkan beasiswa dan menyiapkan berkas pendaftaranmu.",
};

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
    <MotionProvider>
      <main className="pandu-canvas flex min-h-screen flex-col items-center justify-center px-4 py-12 text-[#EEF1F6]">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-[#EEF1F6]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#8FB4E3] text-base font-extrabold text-[#0C1B33]">
              P
            </span>
            <span>Pandu</span>
          </Link>
          <p className="mt-1.5 text-sm text-[#8793A8]">
            Asisten Persiapan Beasiswa
          </p>
        </div>
        <Suspense fallback={<div className="h-96 w-full max-w-lg rounded-3xl border border-[#8FB4E3]/20 bg-[#16294A]" />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </main>
    </MotionProvider>
  );
}
