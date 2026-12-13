export type UserRole = "user" | "admin";

export type DocType =
  | "ktp"
  | "kk"
  | "transkrip"
  | "ktm"
  | "sertifikat"
  | "sktm"
  | "lainnya";

export type VerifyStatus = "belum" | "valid" | "tidak_valid";

export type ApplicationStatus =
  | "draft"
  | "siap"
  | "menunggu_persetujuan"
  | "terkirim"
  | "diterima"
  | "ditolak";

export type EssayStatus = "draf_agen" | "diedit_user" | "disetujui";

export interface Application {
  id: string;
  user_id: string;
  scholarship_id: string;
  skor_kecocokan: number | null;
  alasan_kecocokan: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface ApplicationChecklistItem {
  id: string;
  application_id: string;
  jenis_berkas: DocType;
  document_id: string | null;
  terpenuhi: boolean;
}

export interface Essay {
  id: string;
  application_id: string;
  versi: number;
  isi: string;
  status: EssayStatus;
  created_at: string;
}

export type ReminderChannel = "whatsapp" | "telegram" | "email" | "in_app";

export type ReminderStatus = "terjadwal" | "terkirim" | "gagal";

export interface Reminder {
  id: string;
  user_id: string;
  application_id: string | null;
  pesan: string;
  waktu_kirim: string;
  kanal: ReminderChannel;
  status: ReminderStatus;
}

export type RiskLevel = "rendah" | "tinggi";

export type ActionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "executed"
  | "failed";

export interface AgentAction {
  id: string;
  user_id: string;
  application_id: string | null;
  tipe_aksi: string;
  risk: RiskLevel;
  payload: Record<string, unknown>;
  alasan_agen: string | null;
  status: ActionStatus;
  created_at: string;
  decided_at: string | null;
  executed_at: string | null;
  error: string | null;
}

export type ScholarshipStatus = "pending_review" | "published" | "expired";

export interface DocumentItem {
  id: string;
  user_id: string;
  jenis: DocType;
  storage_path: string;
  hasil_ocr: string | null;
  status_verifikasi: VerifyStatus;
  created_at: string;
}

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
