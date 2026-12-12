import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile-form";
import type { Profile } from "@/types/database";

async function ProfileContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, role, nama, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal, prestasi, created_at, updated_at"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat profil: {error.message}
        {error.code ? ` (kode: ${error.code})` : ""}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Data profil tidak ditemukan untuk akun ini (user id: {user.id}).
        Pastikan trigger `handle_new_user` berjalan saat pendaftaran.
      </div>
    );
  }

  const normalizedProfile: Profile = {
    ...profile,
    ipk: profile.ipk !== null ? Number(profile.ipk) : null,
    prestasi: Array.isArray(profile.prestasi)
      ? profile.prestasi.map(String)
      : [],
  };

  return (
    <ProfileForm
      initialProfile={normalizedProfile}
      email={user.email ?? ""}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Profil Saya
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Lengkapi data akademikmu agar Pandu bisa mencocokkan syarat beasiswa
          secara akurat.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">Memuat profil...</div>
        }
      >
        <ProfileContent />
      </Suspense>
    </div>
  );
}
