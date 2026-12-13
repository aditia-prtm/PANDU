import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kelola Beasiswa",
  description:
    "Kelola daftar beasiswa, status publikasi, dan pemeliharaan sistem admin.",
};
import { connection } from "next/server";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal } from "@/lib/format";
import { SCHOLARSHIP_STATUS_LABELS } from "@/lib/validators/scholarship";
import type { ScholarshipStatus } from "@/types/database";
import { AdminMaintenanceButton } from "@/components/admin-maintenance-button";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STATUS_BADGE_VARIANT: Record<
  ScholarshipStatus,
  "default" | "secondary" | "outline"
> = {
  published: "default",
  pending_review: "secondary",
  expired: "outline",
};

async function AdminScholarshipsList() {
  await connection();
  const supabase = await createClient();

  const { data: scholarships, error } = await supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deadline, status, terakhir_diverifikasi"
    )
    .order("updated_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat daftar beasiswa: {error.message}
      </div>
    );
  }

  if (!scholarships || scholarships.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Belum ada data beasiswa. Klik &ldquo;Tambah Beasiswa&rdquo; untuk
          menambahkan data pertama.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {scholarships.map((item) => {
        const status = item.status as ScholarshipStatus;
        return (
          <Card key={item.id}>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base sm:text-lg">
                    {item.nama}
                  </CardTitle>
                  <Badge variant={STATUS_BADGE_VARIANT[status]}>
                    {SCHOLARSHIP_STATUS_LABELS[status] ?? status}
                  </Badge>
                </div>
                <CardDescription>
                  {item.penyelenggara} • Deadline: {formatTanggal(item.deadline)}
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/scholarships/${item.id}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Edit
                </Link>
              </div>
            </CardHeader>
          </Card>
        );
      })}
    </div>
  );
}

export default function AdminScholarshipsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Kelola Beasiswa
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambah, perbarui, dan verifikasi data katalog beasiswa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminMaintenanceButton />
          <Link href="/admin/scholarships/new" className={buttonVariants()}>
            <Plus className="size-4" />
            Tambah Beasiswa
          </Link>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat data beasiswa...
          </div>
        }
      >
        <AdminScholarshipsList />
      </Suspense>
    </div>
  );
}
