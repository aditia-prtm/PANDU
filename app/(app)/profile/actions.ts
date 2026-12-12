"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, type ProfileInput } from "@/lib/validators/profile";

export interface ProfileActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(
  input: ProfileInput
): Promise<ProfileActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      message: "Sesi kamu telah berakhir. Silakan masuk kembali.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      nama: parsed.data.nama,
      kampus: parsed.data.kampus,
      jurusan: parsed.data.jurusan,
      semester: parsed.data.semester,
      ipk: parsed.data.ipk,
      penghasilan_ortu: parsed.data.penghasilan_ortu,
      daerah_asal: parsed.data.daerah_asal,
      prestasi: parsed.data.prestasi,
    })
    .eq("id", user.id);

  if (error) {
    return {
      ok: false,
      message: "Gagal menyimpan profil. Pastikan skema database sudah dijalankan.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/dashboard");

  return {
    ok: true,
    message: "Profil berhasil disimpan.",
  };
}
