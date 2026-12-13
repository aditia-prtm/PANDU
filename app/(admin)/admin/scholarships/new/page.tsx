import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ScholarshipForm } from "@/components/scholarship-form";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Tambah Beasiswa",
  description:
    "Tambahkan informasi beasiswa baru beserta syarat dan tenggat pendaftarannya.",
};

export default function NewScholarshipPage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/scholarships"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="size-4" />
        Kembali ke Daftar
      </Link>

      <ScholarshipForm />
    </div>
  );
}
