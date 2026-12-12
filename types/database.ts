export type UserRole = "user" | "admin";

export type DocType =
  | "ktp"
  | "kk"
  | "transkrip"
  | "ktm"
  | "sertifikat"
  | "sktm"
  | "lainnya";

export type ScholarshipStatus = "pending_review" | "published" | "expired";

export interface ScholarshipSyarat {
  min_ipk?: number;
  max_semester?: number;
  daerah?: string[];
  berkas?: DocType[];
}

export interface Scholarship {
  id: string;
  nama: string;
  penyelenggara: string;
  deskripsi: string | null;
  sumber_url: string | null;
  deadline: string | null;
  syarat: ScholarshipSyarat;
  status: ScholarshipStatus;
  terakhir_diverifikasi: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  nama: string | null;
  kampus: string | null;
  jurusan: string | null;
  semester: number | null;
  ipk: number | null;
  penghasilan_ortu: string | null;
  daerah_asal: string | null;
  prestasi: string[];
  created_at: string;
  updated_at: string;
}
