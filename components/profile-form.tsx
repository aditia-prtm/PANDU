"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { updateProfileAction } from "@/app/(app)/profile/actions";
import {
  PENGHASILAN_ORTU_LABELS,
  PENGHASILAN_ORTU_OPTIONS,
  profileSchema,
} from "@/lib/validators/profile";
import type { Profile } from "@/types/database";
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

interface ProfileFormProps {
  initialProfile: Profile;
  email: string;
}

export function ProfileForm({ initialProfile, email }: ProfileFormProps) {
  const [nama, setNama] = useState(initialProfile.nama ?? "");
  const [kampus, setKampus] = useState(initialProfile.kampus ?? "");
  const [jurusan, setJurusan] = useState(initialProfile.jurusan ?? "");
  const [semester, setSemester] = useState(
    initialProfile.semester !== null ? String(initialProfile.semester) : ""
  );
  const [ipk, setIpk] = useState(
    initialProfile.ipk !== null ? String(initialProfile.ipk) : ""
  );
  const [penghasilanOrtu, setPenghasilanOrtu] = useState(
    initialProfile.penghasilan_ortu ?? ""
  );
  const [daerahAsal, setDaerahAsal] = useState(
    initialProfile.daerah_asal ?? ""
  );
  const [prestasiList, setPrestasiList] = useState<string[]>(
    initialProfile.prestasi ?? []
  );
  const [newPrestasi, setNewPrestasi] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  function handleAddPrestasi() {
    const trimmed = newPrestasi.trim();
    if (!trimmed) return;
    if (prestasiList.length >= 20) {
      setStatus({ ok: false, message: "Maksimal 20 prestasi." });
      return;
    }
    setPrestasiList((prev) => [...prev, trimmed]);
    setNewPrestasi("");
  }

  function handleRemovePrestasi(index: number) {
    setPrestasiList((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus(null);

    const candidate = {
      nama,
      kampus,
      jurusan,
      semester: semester.trim() === "" ? null : semester,
      ipk: ipk.trim() === "" ? null : ipk,
      penghasilan_ortu: penghasilanOrtu === "" ? null : penghasilanOrtu,
      daerah_asal: daerahAsal,
      prestasi: prestasiList,
    };

    const parsed = profileSchema.safeParse(candidate);
    if (!parsed.success) {
      setStatus({
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
      });
      return;
    }

    setSaving(true);
    const result = await updateProfileAction(parsed.data);
    setSaving(false);
    setStatus(result);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profil Mahasiswa</CardTitle>
        <CardDescription>
          Akun: <span className="font-medium text-foreground">{email}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="nama">Nama Lengkap *</Label>
              <Input
                id="nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama sesuai KTP / KTM"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="kampus">Kampus / Sekolah</Label>
              <Input
                id="kampus"
                value={kampus}
                onChange={(e) => setKampus(e.target.value)}
                placeholder="Contoh: Universitas Sriwijaya"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jurusan">Jurusan / Program Studi</Label>
              <Input
                id="jurusan"
                value={jurusan}
                onChange={(e) => setJurusan(e.target.value)}
                placeholder="Contoh: Teknik Informatika"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="semester">Semester Saat Ini</Label>
              <Input
                id="semester"
                type="number"
                min={1}
                max={14}
                step={1}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="1 – 14"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ipk">IPK Terakhir (Skala 4.00)</Label>
              <Input
                id="ipk"
                type="number"
                min={0}
                max={4}
                step="0.01"
                value={ipk}
                onChange={(e) => setIpk(e.target.value)}
                placeholder="Contoh: 3.65"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="penghasilan_ortu">
                Penghasilan Orang Tua / Wali
              </Label>
              <select
                id="penghasilan_ortu"
                value={penghasilanOrtu}
                onChange={(e) => setPenghasilanOrtu(e.target.value)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Pilih rentang penghasilan</option>
                {PENGHASILAN_ORTU_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {PENGHASILAN_ORTU_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="daerah_asal">Daerah Asal (Kota / Provinsi)</Label>
              <Input
                id="daerah_asal"
                value={daerahAsal}
                onChange={(e) => setDaerahAsal(e.target.value)}
                placeholder="Contoh: Sumsel"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prestasi-input">Prestasi & Pengalaman</Label>
            <div className="flex gap-2">
              <Input
                id="prestasi-input"
                value={newPrestasi}
                onChange={(e) => setNewPrestasi(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddPrestasi();
                  }
                }}
                placeholder="Contoh: Juara 2 Gemastik 2025"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddPrestasi}
              >
                <Plus className="size-4" />
                Tambah
              </Button>
            </div>

            {prestasiList.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {prestasiList.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-1.5 text-sm"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => handleRemovePrestasi(idx)}
                      aria-label={`Hapus ${item}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {status && (
            <p
              role={status.ok ? "status" : "alert"}
              className={`rounded-md border px-3 py-2 text-sm ${
                status.ok
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              {status.message}
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Profil"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
