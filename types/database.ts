export type UserRole = "user" | "admin";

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
