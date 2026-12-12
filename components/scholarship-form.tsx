"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createScholarshipAction,
  deleteScholarshipAction,
  updateScholarshipAction,
} from "@/app/(admin)/admin/scholarships/actions";
import {
  DOC_TYPE_LABELS,
  DOC_TYPE_OPTIONS,
  SCHOLARSHIP_STATUS_LABELS,
  SCHOLARSHIP_STATUS_OPTIONS,
  scholarshipSchema,
} from "@/lib/validators/scholarship";
import type { DocType, Scholarship, ScholarshipStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ScholarshipFormProps {
  initialData?: Scholarship;
}

export function ScholarshipForm({ initialData }: ScholarshipFormProps) {
  const router = useRouter();
  const isEdit = Boolean(initialData);

  const [nama, setNama] = useState(initialData?.nama ?? "");
  const [penyelenggara, setPenyelenggara] = useState(
    initialData?.penyelenggara ?? ""
  );
  const [deskripsi, setDeskripsi] = useState(initialData?.deskripsi ?? "");
  const [sumberUrl, setSumberUrl] = useState(initialData?.sumber_url ?? "");
  const [deadline, setDeadline] = useState(initialData?.deadline ?? "");
  const [terakhirDiverifikasi, setTerakhirDiverifikasi] = useState(
    initialData?.terakhir_diverifikasi ?? ""
  );
  const [status, setStatus] = useState<ScholarshipStatus>(
    initialData?.status ?? "published"
  );
  const [minIpk, setMinIpk] = useState(
    initialData?.syarat?.min_ipk !== undefined
      ? String(initialData.syarat.min_ipk)
      : ""
  );
  const [maxSemester, setMaxSemester] = useState(
    initialData?.syarat?.max_semester !== undefined
      ? String(initialData.syarat.max_semester)
      : ""
  );
  const [daerahText, setDaerahText] = useState(
    initialData?.syarat?.daerah?.join(", ") ?? ""
  );
  const [berkas, setBerkas] = useState<DocType[]>(
    initialData?.syarat?.berkas ?? []
  );

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  function toggleBerkas(doc: DocType) {
    setBerkas((prev) =>
      prev.includes(doc) ? prev.filter((item) => item !== doc) : [...prev, doc]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const daerahList = daerahText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate = {
      nama,
      penyelenggara,
      deskripsi,
      sumber_url: sumberUrl,
      deadline,
      status,
      terakhir_diverifikasi: terakhirDiverifikasi,
      syarat: {
        min_ipk: minIpk.trim() === "" ? undefined : minIpk,
        max_semester: maxSemester.trim() === "" ? undefined : maxSemester,
        daerah: daerahList.length > 0 ? daerahList : undefined,
        berkas: berkas.length > 0 ? berkas : undefined,
      },
    };

    const parsed = scholarshipSchema.safeParse(candidate);
    if (!parsed.success) {
      setFeedback({
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Data beasiswa tidak valid.",
      });
      return;
    }

    setSaving(true);
    const result = isEdit && initialData
      ? await updateScholarshipAction(initialData.id, parsed.data)
      : await createScholarshipAction(parsed.data);
    setSaving(false);

    if (!result.ok) {
      setFeedback(result);
      return;
    }

    if (!isEdit) {
      router.push("/admin/scholarships");
      router.refresh();
      return;
    }

    setFeedback(result);
    router.refresh();
  }

  async function handleDelete() {
    if (!initialData) return;
    const confirmed = window.confirm(
      `Yakin ingin menghapus beasiswa "${initialData.nama}"?`
    );
    if (!confirmed) return;

    setDeleting(true);
    const result = await deleteScholarshipAction(initialData.id);
    setDeleting(false);

    if (!result.ok) {
      setFeedback(result);
      return;
    }

    router.push("/admin/scholarships");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isEdit ? "Edit Data Beasiswa" : "Tambah Beasiswa Baru"}
        </CardTitle>
        <CardDescription>
          Pastikan tautan sumber resmi dan tanggal verifikasi terisi dengan
          akurat.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="nama">Nama Beasiswa *</Label>
              <Input
                id="nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Beasiswa Unggulan Kemendikbudristek"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="penyelenggara">Penyelenggara *</Label>
              <Input
                id="penyelenggara"
                value={penyelenggara}
                onChange={(e) => setPenyelenggara(e.target.value)}
                placeholder="Contoh: Kementerian Pendidikan"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status *</Label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ScholarshipStatus)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {SCHOLARSHIP_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {SCHOLARSHIP_STATUS_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="sumber_url">URL Sumber Resmi</Label>
              <Input
                id="sumber_url"
                type="url"
                value={sumberUrl}
                onChange={(e) => setSumberUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deadline">Deadline Pendaftaran</Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="terakhir_diverifikasi">
                Terakhir Diverifikasi
              </Label>
              <Input
                id="terakhir_diverifikasi"
                type="date"
                value={terakhirDiverifikasi}
                onChange={(e) => setTerakhirDiverifikasi(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="deskripsi">Deskripsi</Label>
              <textarea
                id="deskripsi"
                rows={4}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Ringkasan cakupan beasiswa, jenjang, dan catatan penting..."
                className="flex w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <div>
              <h3 className="text-sm font-semibold">
                Syarat Terstruktur (JSONB)
              </h3>
              <p className="text-xs text-muted-foreground">
                Kosongkan jika tidak ada batasan pada kriteria tersebut.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="min_ipk">Minimal IPK</Label>
                <Input
                  id="min_ipk"
                  type="number"
                  min={0}
                  max={4}
                  step="0.01"
                  value={minIpk}
                  onChange={(e) => setMinIpk(e.target.value)}
                  placeholder="Contoh: 3.00"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="max_semester">Maksimal Semester</Label>
                <Input
                  id="max_semester"
                  type="number"
                  min={1}
                  max={14}
                  step={1}
                  value={maxSemester}
                  onChange={(e) => setMaxSemester(e.target.value)}
                  placeholder="Contoh: 6"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="daerah">
                  Daerah Sasaran (pisahkan dengan koma)
                </Label>
                <Input
                  id="daerah"
                  value={daerahText}
                  onChange={(e) => setDaerahText(e.target.value)}
                  placeholder="Contoh: Sumsel, Lampung, DKI Jakarta"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label>Berkas Wajib</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {DOC_TYPE_OPTIONS.map((doc) => (
                    <label
                      key={doc}
                      className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-muted/40"
                    >
                      <input
                        type="checkbox"
                        checked={berkas.includes(doc)}
                        onChange={() => toggleBerkas(doc)}
                        className="size-4 accent-primary"
                      />
                      <span>{DOC_TYPE_LABELS[doc]}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {feedback && (
            <p
              role={feedback.ok ? "status" : "alert"}
              className={`rounded-md border px-3 py-2 text-sm ${
                feedback.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {feedback.message}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {isEdit ? (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting || saving}
              >
                {deleting ? "Menghapus..." : "Hapus Beasiswa"}
              </Button>
            ) : (
              <div />
            )}

            <Button type="submit" disabled={saving || deleting}>
              {saving
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Tambah Beasiswa"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
