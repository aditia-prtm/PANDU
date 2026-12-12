import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "nama, role, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal"
    )
    .eq("id", user.id)
    .maybeSingle();

  const requiredFields = [
    profile?.nama,
    profile?.kampus,
    profile?.jurusan,
    profile?.semester,
    profile?.ipk,
    profile?.penghasilan_ortu,
    profile?.daerah_asal,
  ];
  const filledCount = requiredFields.filter(
    (v) => v !== null && v !== undefined && v !== ""
  ).length;
  const isProfileComplete = filledCount === requiredFields.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Halo, {profile?.nama || user.email}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Selamat datang di Pandu. Lengkapi profilmu agar agen dapat mencocokkan
          beasiswa yang paling relevan.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Kelengkapan Profil</CardTitle>
              <Badge variant={isProfileComplete ? "default" : "secondary"}>
                {filledCount}/{requiredFields.length} terisi
              </Badge>
            </div>
            <CardDescription>
              Data akademik dan latar belakang dipakai untuk menyaring syarat
              beasiswa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/profile" className={buttonVariants()}>
              {isProfileComplete ? "Lihat & Ubah Profil" : "Lengkapi Profil"}
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status Akun</CardTitle>
            <CardDescription>
              Terhubung sebagai {user.email}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Peran:{" "}
              <span className="font-medium text-foreground">
                {profile?.role === "admin" ? "Admin" : "Mahasiswa"}
              </span>
            </p>
            <p>
              Katalog beasiswa, brankas berkas, dan kotak persetujuan agen akan
              tersedia pada tahap berikutnya.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">Memuat dasbor...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
