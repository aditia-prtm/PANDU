# Pandu: Asisten Persiapan & Pelacakan Beasiswa

<div align="center">

**Otonom untuk risiko rendah. Persetujuan manusia untuk risiko tinggi. Semuanya tercatat.**

Platform web untuk membantu mahasiswa Indonesia menemukan beasiswa yang sesuai profil akademik, merapikan berkas pendaftaran secara privat, dan memantau tenggat waktu dengan kendali penuh di tangan pengguna.

![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-087EA4?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-Vercel_AI_SDK-F55036?style=for-the-badge)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-15.0.2-0055FF?style=for-the-badge&logo=framer&logoColor=white)

</div>

---

## Daftar Isi

- [Latar Belakang & Nilai Utama](#latar-belakang--nilai-utama)
- [Fitur Utama Produk](#fitur-utama-produk)
- [Hierarki Tipografi & Desain Brand](#hierarki-tipografi--desain-brand)
- [Peran Pengguna & Alur Kerja](#peran-pengguna--alur-kerja)
- [Arsitektur Sistem & API](#arsitektur-sistem--api)
- [Tech Stack](#tech-stack)
- [Panduan Instalasi & Menjalankan Aplikasi](#panduan-instalasi--menjalankan-aplikasi)
- [Konfigurasi Environment Variables](#konfigurasi-environment-variables)
- [Perintah Verifikasi & Pengujian](#perintah-verifikasi--pengujian)
- [Struktur Direktori Proyek](#struktur-direktori-proyek)
- [Kebijakan Keamanan & Privasi](#kebijakan-keamanan--privasi)
- [Dokumentasi Terkait](#dokumentasi-terkait)

---

## Latar Belakang & Nilai Utama

Banyak mahasiswa melewatkan peluang beasiswa bukan karena kurang memenuhi syarat, melainkan karena kesulitan menyaring ketentuan yang tersebar, mengelola berkas yang berulang, dan memantau batas waktu pendaftaran.

Pandu hadir **bukan sebagai chatbot**, melainkan sebagai ruang kerja terstruktur dengan tata kelola risiko yang jelas:

1. **Otonom untuk Risiko Rendah (`rendah`)**: Pekerjaan pembacaan dan persiapan awal (pencocokan syarat, pemeriksaan kelengkapan berkas, pengingat tenggat) berjalan otomatis di latar belakang.
2. **Persetujuan Manusia untuk Risiko Tinggi (`tinggi`)**: Aksi yang mengikat (mengunci draf esai atau memfinalisasi paket pengajuan) selalu dibuat dengan status `pending` di `agent_actions` dan tidak dijalankan sebelum pengguna menekan **Setujui**.
3. **Kedaluwarsa Otomatis 7 Hari**: Proposal berisiko tinggi yang tidak diputuskan selama 7 hari akan ditandai kedaluwarsa oleh cron harian agar kotak persetujuan tetap bersih.
4. **Tidak Pernah Submit Otomatis**: Pandu tidak pernah mengirim pendaftaran ke portal beasiswa eksternal secara otomatis. Status `terkirim` hanya dicatat setelah pengguna mengunduh paket dan mengonfirmasinya sendiri.

---

## Fitur Utama Produk

### 1. Pencocokan Beasiswa Terstruktur

- Menyaring katalog beasiswa aktif berdasarkan profil mahasiswa (IPK, semester aktif, jurusan, penghasilan orang tua, dan daerah asal) menggunakan filter terstruktur di `lib/agent/matching.ts`.
- Menghitung skor kecocokan, daftar berkas yang masih kurang, serta penjelasan alasan kecocokan yang dihasilkan melalui Vercel AI SDK (`@ai-sdk/groq`).
- Setiap beasiswa menyertakan tautan sumber resmi penyelenggara (`sumber_url`) dan tanggal verifikasi terakhir (`terakhir_diverifikasi`).

### 2. Brankas Berkas Privat & Ekstraksi OCR

- Mahasiswa mengunggah dokumen sensitif (KTP, Kartu Keluarga, KTM, transkrip nilai, sertifikat) satu kali ke penyimpanan privat Supabase (`documents` bucket).
- Mendukung ekstraksi teks otomatis melalui `unpdf` (untuk PDF) dan `tesseract.js` / Groq Vision melalui `POST /api/documents/[id]/ocr`, lengkap dengan koreksi manual oleh pengguna.

### 3. Workspace Pengajuan & Editor Esai Berversi

- Setiap beasiswa yang dilamar memiliki workspace khusus (`/applications/[id]`) yang menyinkronkan checklist syarat dengan berkas di Brankas Berkas.
- Menyediakan editor draf esai motivasi berversi (`essays`) yang disusun berdasarkan fakta profil mahasiswa dan hanya bisa dikunci melalui alur persetujuan.
- Menghasilkan paket pengajuan siap unduh (`GET /api/applications/[id]/package`) setelah finalisasi disetujui.

### 4. Kotak Persetujuan Real-Time

- Halaman `/approvals` menampilkan seluruh usulan aksi berisiko tinggi lengkap dengan `alasan_agen` dan detail payload.
- Terhubung dengan Supabase Realtime untuk memperbarui status secara langsung, serta menjalankan eksekutor idempoten (`lib/agent/executors.ts`) saat disetujui.

### 5. Pengingat Tenggat & Jejak Audit Transparan

- Cron harian (`/api/cron/daily`) mengirim pengingat in-app pada H-7, H-3, dan H-1 sebelum batas waktu pendaftaran (`/notifications`).
- Setiap tindakan agen, keputusan pengguna, dan perubahan status dicatat ke `audit_logs` dan dapat ditinjau di `/history`.

---

## Hierarki Tipografi & Desain Brand

Pandu menggunakan identitas visual **Midnight Navy** yang tegas dan tenang dengan dukungan animasi terukur melalui `framer-motion` (menghormati `prefers-reduced-motion`).

- **Font Utama**: `Plus Jakarta Sans` (bobot `400`, `500`, `600`, `700`, `800`) untuk judul dan teks antarmuka.
- **Font Monospace**: `Geist Mono` untuk detail payload teknis dan log audit.

### Palet Warna Resmi

| Token | Kode Hex | Peran Visual | Rasio Kontras Terukur |
|---|---|---|---|
| **Latar** | `#0C1B33` | Kanvas utama aplikasi & gradasi gelap (`.pandu-canvas`) | Basis kanvas |
| **Permukaan** | `#16294A` | Kartu, form, dropdown, dan panel konten | Basis kartu |
| **Teks Utama** | `#EEF1F6` | Judul, label kontrol, dan isi konten utama | 15.20:1 di `#0C1B33`, 12.79:1 di `#16294A` |
| **Aksen** | `#8FB4E3` | Tombol utama, tab aktif, dan sorotan interaktif | 8.04:1 (dengan `#0C1B33`) |
| **Teks Redup** | `#8793A8` | Subjudul, deskripsi pendukung, dan metadata | 5.55:1 di `#0C1B33`, 4.67:1 di `#16294A` |

---

## Peran Pengguna & Alur Kerja

| Peran | Akses & Kemampuan |
|---|---|
| **Mahasiswa (`user`)** | Mengelola profil akademik, mengunggah berkas privat, melihat rekomendasi beasiswa, menyusun draf esai, menyetujui/menolak proposal agen di `/approvals`, mengunduh paket pengajuan, dan memantau riwayat audit. |
| **Admin (`admin`)** | Seluruh akses mahasiswa ditambah manajemen katalog beasiswa di `/admin/scholarships` (buat, sunting, terbitkan, tandai kedaluwarsa, dan lihat ringkasan audit log sistem). |

```mermaid
flowchart LR
    A[Agen Mengajukan Aksi] --> B{Tingkat Risiko?}
    B -- rendah --> C[Eksekusi Otomatis]
    C --> D[Catat ke agent_actions & audit_logs]
    B -- tinggi --> E[Simpan status pending di agent_actions]
    E --> F{Keputusan User di /approvals}
    F -- Setujui --> G[Jalankan Eksekutor Idempoten]
    G --> D
    F -- Tolak --> H[Tandai rejected & Catat Log]
    F -- Lewat 7 Hari --> I[Cron Harian Tandai Kedaluwarsa]
```

---

## Arsitektur Sistem & API

### Endpoint API & Cron

| Endpoint | Otorisasi | Fungsi |
|---|---|---|
| `GET /api/applications/[id]/package` | Sesi user terautentikasi | Menghasilkan dan mengunduh paket ringkasan pengajuan final |
| `POST /api/documents/[id]/ocr` | Sesi user terautentikasi | Menjalankan ekstraksi teks PDF/gambar tanpa mencatat isi mentah ke log |
| `GET /api/cron/daily` | `Authorization: Bearer <CRON_SECRET>` | Mengakhiri proposal `pending` > 7 hari, menandai beasiswa lewat tenggat, dan mengirim pengingat H-7/H-3/H-1 |

### Tabel Database Utama (`db/schema.sql`)

- `profiles`: Data akademik, latar belakang ekonomi, daerah asal, prestasi, dan peran (`user` / `admin`).
- `scholarships`: Katalog beasiswa terstruktur (`syarat` JSONB, `deadline`, `sumber_url`, `status`, `terakhir_diverifikasi`).
- `documents`: Metadata dokumen privat di bucket `documents` (`ktp`, `kk`, `ktm`, `transkrip`, `sertifikat`, `lainnya`).
- `applications`: Status pengajuan per beasiswa (`draft`, `siap`, `menunggu_persetujuan`, `terkirim`, `diterima`, `ditolak`).
- `essays`: Draf esai motivasi berversi per pengajuan.
- `agent_actions`: Antrean aksi agen dengan `risk` (`rendah` / `tinggi`), `alasan_agen`, dan status eksekusi.
- `audit_logs`: Catatan riwayat permanen untuk setiap aktivitas agen, pengguna, dan admin.
- `reminders`: Pengingat tenggat in-app terjadwal.

---

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework & Runtime | Next.js 16.5.1 (App Router, Turbopack), React 19.3.1, TypeScript 5 |
| Styling & Animasi | Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Framer Motion 15.0.2, Lucide React |
| Database, Auth & Storage | Supabase (PostgreSQL, Row-Level Security, Auth, Private Storage) |
| Orkestrasi AI | Vercel AI SDK (`ai`) + `@ai-sdk/groq` |
| Ekstraksi Dokumen | `unpdf` (PDF) & `tesseract.js` / Groq Vision |
| Validasi | Zod |
| Deployment & Cron | Vercel + Vercel Cron (`vercel.json`) |

---

## Panduan Instalasi & Menjalankan Aplikasi

### Prasyarat

- Node.js versi 20 atau lebih baru dan `npm`
- Proyek [Supabase](https://supabase.com) aktif
- API Key [Groq](https://console.groq.com)

### Langkah Instalasi

1. **Pasang dependensi**

   ```bash
   npm install
   ```

2. **Salin dan isi file environment**

   ```bash
   cp .env.local.example .env.local
   ```

3. **Inisialisasi database di Supabase SQL Editor**

   Jalankan file SQL berikut secara berurutan:
   1. [`db/schema.sql`](db/schema.sql) (membuat tabel, enum, trigger profil, kebijakan RLS, dan bucket privat `documents`)
   2. [`db/seed_scholarships.sql`](db/seed_scholarships.sql) *(opsional: mengisi data awal katalog beasiswa)*

4. **Konfigurasi Redirect Auth di Supabase**

   Tambahkan URL aplikasi dan `<DOMAIN_ANDA>/auth/callback` pada menu **Authentication > URL Configuration > Redirect URLs** di dasbor Supabase.

5. **Jalankan server pengembangan**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Konfigurasi Environment Variables

| Variabel | Cakupan | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client & Server | Publishable / anon key Supabase |
| `SUPABASE_SECRET_KEY` | Server only | Service role key Supabase (hanya di `lib/supabase/admin.ts` dan route server) |
| `GROQ_API_KEY` | Server only | API key Groq untuk penjelasan pencocokan dan penyusunan draf |
| `CRON_SECRET` | Server only | Token Bearer untuk mengotorisasi endpoint `/api/cron/daily` |

---

## Perintah Verifikasi & Pengujian

```bash
# Pemeriksaan aturan kode dan ESLint
npm run lint

# Kompilasi TypeScript dan build produksi Next.js
npm run build

# Menjalankan server produksi secara lokal
npm run start
```

---

## Struktur Direktori Proyek

```text
pandu/
├── app/
│   ├── page.tsx                              # Landing page publik
│   ├── layout.tsx                            # Root layout & font Plus Jakarta Sans
│   ├── globals.css                           # Token warna & utilitas .pandu-canvas
│   ├── (auth)/
│   │   ├── login/page.tsx                    # Halaman masuk & daftar
│   │   └── auth/callback/route.ts            # Callback verifikasi auth Supabase
│   ├── (app)/                                # Rute mahasiswa terautentikasi
│   │   ├── dashboard/page.tsx                # Dasbor kesiapan & rekomendasi
│   │   ├── scholarships/page.tsx             # Katalog beasiswa & detail
│   │   ├── applications/page.tsx             # Daftar & workspace pengajuan
│   │   ├── documents/page.tsx                # Brankas berkas & OCR
│   │   ├── approvals/page.tsx                # Kotak persetujuan real-time
│   │   ├── notifications/page.tsx            # Notifikasi pengingat tenggat
│   │   ├── history/page.tsx                  # Riwayat & audit log
│   │   └── profile/page.tsx                  # Profil akademik mahasiswa
│   ├── (admin)/admin/scholarships/           # Manajemen katalog beasiswa admin
│   └── api/
│       ├── applications/[id]/package/        # Unduh paket pengajuan
│       ├── documents/[id]/ocr/               # Pemrosesan OCR dokumen
│       └── cron/daily/                       # Cron harian & pengingat
├── components/
│   ├── landing/                              # Komponen landing page & MotionProvider
│   ├── ui/                                   # Komponen dasar shadcn/ui
│   └── ...                                   # Komponen fitur & navigasi
├── lib/
│   ├── agent/                                # matching, risk, checklist, essay, executors, audit, reminders
│   ├── ai/ocr.ts                             # Helper ekstraksi OCR
│   ├── supabase/                             # Client browser, server, middleware, admin
│   └── validators/                           # Skema validasi Zod
├── db/
│   ├── schema.sql                            # Skema database & RLS (source of truth)
│   └── seed_scholarships.sql                 # Data awal beasiswa
├── scripts/
│   └── test-agent-core.ts                    # Skrip pengujian inti agen
├── docs/                                     # Spesifikasi produk & arsitektur
└── vercel.json                               # Jadwal cron harian (0 1 * * * UTC)
```

---

## Kebijakan Keamanan & Privasi

- **Row-Level Security (RLS)**: Aktif di seluruh tabel milik pengguna; mahasiswa hanya dapat membaca dan mengubah data miliknya sendiri.
- **Isolasi Kunci Rahasia**: `SUPABASE_SECRET_KEY` tidak pernah dikirim ke browser dan hanya dipakai di kode server.
- **Penyimpanan Berkas Privat**: Bucket `documents` bersifat privat; akses file hanya melalui tautan bertanda tangan sementara (*signed URL*), dan isi dokumen maupun hasil OCR tidak pernah ditulis ke log.
- **Validasi Input & Sesi**: Seluruh Server Action dan API divalidasi dengan Zod, serta `user_id` selalu diambil dari sesi autentikasi Supabase di server.

---

## Dokumentasi Terkait

- [`AGENTS.md`](AGENTS.md): Aturan kerja agen coding, batasan keamanan, dan konvensi repositori.
- [`docs/PRD.md`](docs/PRD.md): Tujuan produk, kebutuhan fungsional, dan target metrik.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): Arsitektur folder, alur data, dan konfigurasi environment.
- [`docs/DATABASE.md`](docs/DATABASE.md): Skema relasi tabel, kebijakan RLS, dan storage.
- [`docs/AGENT_WORKFLOWS.md`](docs/AGENT_WORKFLOWS.md): Daftar tool agen, tingkat risiko, dan siklus aksi.
- [`docs/PAGES_AND_FEATURES.md`](docs/PAGES_AND_FEATURES.md): Alur pengguna dan kriteria penerimaan tiap halaman.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): Urutan pengerjaan dan daftar periksa fitur.
