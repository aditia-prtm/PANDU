import { z } from "zod";

export const PENGHASILAN_ORTU_OPTIONS = ["<2jt", "2-5jt", ">5jt"] as const;

export const PENGHASILAN_ORTU_LABELS: Record<
  (typeof PENGHASILAN_ORTU_OPTIONS)[number],
  string
> = {
  "<2jt": "Di bawah Rp2.000.000 / bulan",
  "2-5jt": "Rp2.000.000 – Rp5.000.000 / bulan",
  ">5jt": "Di atas Rp5.000.000 / bulan",
};

const emptyToNull = (val: unknown) => {
  if (val === "" || val === undefined || val === null) {
    return null;
  }
  return val;
};

export const profileSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(120, "Nama lengkap maksimal 120 karakter"),
  kampus: z
    .string()
    .trim()
    .max(150, "Nama kampus maksimal 150 karakter")
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  jurusan: z
    .string()
    .trim()
    .max(150, "Nama jurusan maksimal 150 karakter")
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  semester: z.preprocess(
    emptyToNull,
    z.coerce
      .number({ error: "Semester harus berupa angka" })
      .int("Semester harus bilangan bulat")
      .min(1, "Semester minimal 1")
      .max(14, "Semester maksimal 14")
      .nullable()
  ),
  ipk: z.preprocess(
    emptyToNull,
    z.coerce
      .number({ error: "IPK harus berupa angka" })
      .min(0, "IPK minimal 0.00")
      .max(4, "IPK maksimal 4.00")
      .nullable()
  ),
  penghasilan_ortu: z.preprocess(
    emptyToNull,
    z.enum(PENGHASILAN_ORTU_OPTIONS, {
      error: "Pilih rentang penghasilan orang tua yang valid",
    }).nullable()
  ),
  daerah_asal: z
    .string()
    .trim()
    .max(100, "Daerah asal maksimal 100 karakter")
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  prestasi: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Prestasi tidak boleh kosong")
        .max(200, "Setiap prestasi maksimal 200 karakter")
    )
    .max(20, "Maksimal 20 prestasi"),
});

export type ProfileInput = z.infer<typeof profileSchema>;
