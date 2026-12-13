-- =====================================================
-- PANDU: skema database (Supabase / PostgreSQL)
-- Jalankan di Supabase Dashboard > SQL Editor
-- =====================================================

-- 0. EKSTENSI
create extension if not exists vector;    -- pgvector untuk embedding
create extension if not exists pg_cron;   -- penjadwal (dipakai nanti untuk pengingat)

-- 1. ENUM (daftar pilihan tetap)
create type user_role as enum ('user', 'admin');
create type doc_type as enum ('ktp', 'kk', 'transkrip', 'ktm', 'sertifikat', 'sktm', 'lainnya');
create type verify_status as enum ('belum', 'valid', 'tidak_valid');
create type scholarship_status as enum ('pending_review', 'published', 'expired');
create type application_status as enum ('draft', 'siap', 'menunggu_persetujuan', 'terkirim', 'diterima', 'ditolak');
create type essay_status as enum ('draf_agen', 'diedit_user', 'disetujui');
create type risk_level as enum ('rendah', 'tinggi');
create type action_status as enum ('pending', 'approved', 'rejected', 'executed', 'failed');
create type reminder_channel as enum ('whatsapp', 'telegram', 'email', 'in_app');
create type reminder_status as enum ('terjadwal', 'terkirim', 'gagal');

-- 2. FUNGSI BANTU
-- Otomatis memperbarui kolom updated_at
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- 3. TABEL: PROFIL PENGGUNA
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'user',
  nama text,
  kampus text,
  jurusan text,
  semester int,
  ipk numeric(3,2),
  penghasilan_ortu text,          -- contoh: '<2jt', '2-5jt', '>5jt'
  daerah_asal text,
  prestasi jsonb not null default '[]'::jsonb,
  embedding vector(1536),         -- hasil embedding profil (untuk pencocokan)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- Fungsi cek admin (security definer supaya tidak kena RLS berulang)
create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Otomatis buat profil saat user baru mendaftar
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nama) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- 4. TABEL: DOKUMEN (brankas berkas)
create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  jenis doc_type not null,
  storage_path text not null,     -- path file di Supabase Storage
  hasil_ocr text,
  status_verifikasi verify_status not null default 'belum',
  created_at timestamptz not null default now()
);
create index idx_documents_user on documents(user_id);

-- 5. TABEL: BEASISWA (diisi manual oleh admin)
create table scholarships (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  penyelenggara text not null,
  deskripsi text,
  sumber_url text,
  deadline date,
  syarat jsonb not null default '{}'::jsonb,
    -- contoh: {"min_ipk": 3.0, "max_semester": 6, "daerah": ["Sumsel"],
    --          "berkas": ["ktp", "kk", "transkrip"]}
  status scholarship_status not null default 'published',
  terakhir_diverifikasi date,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_scholarships_status_deadline on scholarships(status, deadline);
create trigger trg_scholarships_updated before update on scholarships
  for each row execute function set_updated_at();

-- 6. TABEL: PENGAJUAN BEASISWA
create table applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  scholarship_id uuid not null references scholarships(id) on delete cascade,
  skor_kecocokan numeric(5,2),    -- 0-100
  alasan_kecocokan text,
  status application_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, scholarship_id)
);
create index idx_applications_user on applications(user_id);
create trigger trg_applications_updated before update on applications
  for each row execute function set_updated_at();

-- 7. TABEL: CHECKLIST BERKAS PER PENGAJUAN
create table application_checklist (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  jenis_berkas doc_type not null,
  document_id uuid references documents(id) on delete set null,
  terpenuhi boolean not null default false
);
create index idx_checklist_app on application_checklist(application_id);

-- 8. TABEL: ESAI
create table essays (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  versi int not null default 1,
  isi text not null,
  status essay_status not null default 'draf_agen',
  created_at timestamptz not null default now()
);
create index idx_essays_app on essays(application_id);

-- 9. TABEL: AKSI AGEN (inti human-in-the-loop)
create table agent_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  application_id uuid references applications(id) on delete cascade,
  tipe_aksi text not null,        -- contoh: 'kirim_pengingat', 'finalisasi_aplikasi'
  risk risk_level not null,
  payload jsonb not null default '{}'::jsonb,
  alasan_agen text,
  status action_status not null default 'pending',
  created_at timestamptz not null default now(),
  decided_at timestamptz,         -- kapan user menyetujui/menolak
  executed_at timestamptz,
  error text
);
create index idx_actions_user_status on agent_actions(user_id, status);

-- 10. TABEL: PENGINGAT
create table reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  application_id uuid references applications(id) on delete cascade,
  pesan text not null,
  waktu_kirim timestamptz not null,
  kanal reminder_channel not null default 'telegram',
  status reminder_status not null default 'terjadwal'
);
create index idx_reminders_due on reminders(status, waktu_kirim);

-- 11. TABEL: AUDIT LOG
create table audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete set null,
  pelaku text not null,           -- 'agen', 'user', atau 'admin'
  aksi text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_user on audit_logs(user_id, created_at desc);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- Catatan: agen berjalan di server memakai service_role key,
-- yang otomatis melewati RLS. Jangan pernah taruh key itu di frontend.
-- =====================================================
alter table profiles enable row level security;
alter table documents enable row level security;
alter table scholarships enable row level security;
alter table applications enable row level security;
alter table application_checklist enable row level security;
alter table essays enable row level security;
alter table agent_actions enable row level security;
alter table reminders enable row level security;
alter table audit_logs enable row level security;

-- profiles: user hanya akses profil sendiri (admin boleh baca semua)
create policy "profil sendiri - baca" on profiles for select
  using (id = auth.uid() or is_admin());
create policy "profil sendiri - ubah" on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
  -- baris with check mencegah user mengubah role dirinya menjadi admin

-- documents: milik sendiri
create policy "dokumen sendiri" on documents for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- scholarships: semua user login boleh baca yang published atau yang sudah diajukannya, admin kelola semua
create policy "beasiswa published - baca" on scholarships for select
  using (
    status = 'published'
    or is_admin()
    or exists (
      select 1 from applications a
      where a.scholarship_id = scholarships.id and a.user_id = auth.uid()
    )
  );
create policy "beasiswa - admin kelola" on scholarships for all
  using (is_admin()) with check (is_admin());

-- applications: milik sendiri
create policy "pengajuan sendiri" on applications for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- checklist: lewat kepemilikan pengajuan
create policy "checklist sendiri" on application_checklist for all
  using (exists (select 1 from applications a
                 where a.id = application_id and a.user_id = auth.uid()))
  with check (exists (select 1 from applications a
                      where a.id = application_id and a.user_id = auth.uid()));

-- essays: lewat kepemilikan pengajuan
create policy "esai sendiri" on essays for all
  using (exists (select 1 from applications a
                 where a.id = application_id and a.user_id = auth.uid()))
  with check (exists (select 1 from applications a
                      where a.id = application_id and a.user_id = auth.uid()));

-- agent_actions: user boleh lihat aksinya sendiri dan memutuskan (setujui/tolak).
-- Pembuatan aksi dan eksekusi hanya oleh agen (service_role), jadi tidak ada policy insert.
create policy "aksi sendiri - baca" on agent_actions for select
  using (user_id = auth.uid());
create policy "aksi sendiri - putuskan" on agent_actions for update
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status in ('approved', 'rejected'));

-- reminders & audit_logs: user hanya boleh baca miliknya
create policy "pengingat sendiri - baca" on reminders for select
  using (user_id = auth.uid());
create policy "audit sendiri - baca" on audit_logs for select
  using (user_id = auth.uid() or is_admin());

-- =====================================================
-- GRANTS (izin dasar Postgres sebelum RLS dievaluasi)
-- =====================================================
grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.scholarships to authenticated;
grant select, insert, update, delete on public.applications to authenticated;
grant select, insert, update, delete on public.application_checklist to authenticated;
grant select, insert, update, delete on public.essays to authenticated;
grant select, update on public.agent_actions to authenticated;
grant select on public.reminders to authenticated;
grant select on public.audit_logs to authenticated;
grant execute on function public.is_admin() to authenticated;

-- =====================================================
-- STORAGE: bucket privat untuk berkas (path: {user_id}/nama_file)
-- =====================================================
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

create policy "berkas sendiri - baca" on storage.objects for select
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "berkas sendiri - upload" on storage.objects for insert
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "berkas sendiri - hapus" on storage.objects for delete
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);