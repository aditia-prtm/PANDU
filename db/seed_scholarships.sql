-- =====================================================
-- PANDU: Seed 24 real scholarships (run in Supabase SQL Editor)
-- =====================================================

insert into public.scholarships (
  nama,
  penyelenggara,
  deskripsi,
  sumber_url,
  deadline,
  syarat,
  status,
  terakhir_diverifikasi
) values
(
  'Beasiswa LPDP Reguler',
  'Lembaga Pengelola Dana Pendidikan (Kemenkeu)',
  'Beasiswa penuh jenjang Magister dan Doktor di dalam maupun luar negeri dari Kementerian Keuangan RI, mencakup biaya pendidikan dan biaya hidup.',
  'https://lpdp.kemenkeu.go.id/',
  '2027-02-28',
  '{"min_ipk": 3.0, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa LPDP Afirmasi',
  'Lembaga Pengelola Dana Pendidikan (Kemenkeu)',
  'Program beasiswa LPDP untuk putra-putri Papua, daerah afirmasi, prasejahtera, dan penyandang disabilitas.',
  'https://lpdp.kemenkeu.go.id/en/beasiswa/afirmasi/',
  '2027-02-28',
  '{"min_ipk": 2.5, "berkas": ["ktp", "kk", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Unggulan Masyarakat Berprestasi',
  'Kemendikbudristek RI',
  'Beasiswa bagi mahasiswa S1, S2, dan S3 berprestasi di perguruan tinggi dalam negeri terakreditasi.',
  'https://beasiswaunggulan.kemdikbud.go.id/',
  '2027-07-15',
  '{"min_ipk": 3.25, "max_semester": 3, "berkas": ["ktp", "ktm", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Kartu Indonesia Pintar (KIP) Kuliah Merdeka',
  'Puslapdik Kemendikbudristek RI',
  'Bantuan biaya pendidikan dan biaya hidup bagi mahasiswa baru dari keluarga kurang mampu secara ekonomi.',
  'https://kip-kuliah.kemdikbud.go.id/',
  '2027-08-31',
  '{"max_semester": 1, "berkas": ["ktp", "kk", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Pendidikan Indonesia (BPI)',
  'Kemendikbudristek & LPDP',
  'Beasiswa bergelar bagi calon dosen, guru, pelaku budaya, dan mahasiswa berprestasi di dalam maupun luar negeri.',
  'https://beasiswa.kemdikbud.go.id/',
  '2027-05-31',
  '{"min_ipk": 3.0, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Djarum Beasiswa Plus',
  'Djarum Foundation',
  'Beasiswa dana pendidikan selama 1 tahun disertai pelatihan soft skills (Character Building, Leadership, Nation Building) bagi mahasiswa S1/D4 semester 4.',
  'https://djarumbeasiswaplus.org/',
  '2027-05-20',
  '{"min_ipk": 3.0, "max_semester": 4, "berkas": ["ktp", "ktm", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Bank Indonesia (GenBI)',
  'Bank Indonesia',
  'Beasiswa bagi mahasiswa S1 PTN/PTS mitra Bank Indonesia disertai keanggotaan komunitas Generasi Baru Indonesia (GenBI).',
  'https://www.bi.go.id/',
  '2027-03-15',
  '{"min_ipk": 3.0, "max_semester": 6, "berkas": ["ktp", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Program Kepemimpinan TELADAN',
  'Tanoto Foundation',
  'Beasiswa penuh + tunjangan bulanan dan pengembangan kepemimpinan terstruktur untuk mahasiswa S1 semester 1 di kampus mitra.',
  'https://www.tanotofoundation.org/id/teladan/',
  '2027-09-30',
  '{"max_semester": 1, "berkas": ["ktp", "ktm", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa BCA Finance Peduli',
  'PT BCA Finance',
  'Bantuan biaya pendidikan per semester bagi mahasiswa aktif S1 dari berbagai jurusan di seluruh Indonesia.',
  'https://bcafinance.co.id/beasiswa-bca-finance-peduli',
  '2027-06-30',
  '{"min_ipk": 3.2, "max_semester": 6, "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Karya Salemba Empat (KSE)',
  'Yayasan Karya Salemba Empat',
  'Tunjangan biaya hidup bulanan dan pembinaan karier untuk mahasiswa S1 di 35+ PTN mitra di Indonesia.',
  'https://kse.or.id/',
  '2027-04-15',
  '{"min_ipk": 2.75, "max_semester": 6, "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Cendekia BAZNAS (BCB)',
  'Badan Amil Zakat Nasional (BAZNAS)',
  'Beasiswa bantuan UKT dan pembinaan bagi mahasiswa S1 di kampus mitra BAZNAS seluruh Indonesia.',
  'https://baznas.go.id/beasiswa',
  '2027-08-15',
  '{"min_ipk": 3.0, "max_semester": 5, "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'BSI Scholarship Inspirasi',
  'Bank Syariah Indonesia & BSI Maslahat',
  'Program beasiswa untuk mahasiswa S1 yang memiliki keterbatasan ekonomi namun berprestasi dan aktif berorganisasi.',
  'https://bsimaslahat.org/bsi-scholarship/',
  '2027-09-20',
  '{"min_ipk": 3.0, "max_semester": 4, "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Pertamina Sobat Bumi',
  'Pertamina Foundation',
  'Beasiswa penuh bagi mahasiswa S1 berprestasi yang aktif dalam isu lingkungan dan energi berkelanjutan.',
  'https://beasiswa.pertaminafoundation.org/',
  '2027-04-30',
  '{"min_ipk": 3.0, "max_semester": 6, "berkas": ["ktp", "ktm", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Van Deventer-Maas Indonesia (VDMI)',
  'Yayasan Van Deventer-Maas Indonesia',
  'Beasiswa bulanan dan pelatihan kapasitas diri untuk mahasiswa S1/D4/D3 dari keluarga prasejahtera.',
  'https://vandeventermaas.or.id/',
  '2027-03-10',
  '{"min_ipk": 3.0, "max_semester": 6, "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Amartha Cendekia Scholarship',
  'Amartha Foundation',
  'Beasiswa khusus mahasiswi S1 di bidang STEM dan ekonomi yang berkomitmen memberdayakan komunitas daerah.',
  'https://amartha.com/',
  '2027-06-15',
  '{"min_ipk": 3.0, "max_semester": 6, "berkas": ["ktp", "ktm", "transkrip"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Sea Scholarship Indonesia',
  'Sea Group (Shopee, Garena, SeaBank)',
  'Beasiswa biaya kuliah penuh, uang saku, dan kesempatan magang bagi mahasiswa S1 di kampus mitra.',
  'https://www.seascholarships.com/',
  '2027-03-31',
  '{"min_ipk": 3.5, "max_semester": 4, "berkas": ["ktp", "ktm", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa MEXT (Monbukagakusho)',
  'Pemerintah Jepang (Kedubes Jepang di Indonesia)',
  'Beasiswa penuh Pemerintah Jepang untuk jenjang D2, S1, S2, dan S3 di universitas Jepang.',
  'https://www.id.emb-japan.go.id/sch.html',
  '2027-05-15',
  '{"min_ipk": 3.2, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Chevening Scholarships',
  'Pemerintah Inggris (FCDO)',
  'Beasiswa penuh S2 selama 1 tahun di Inggris untuk calon pemimpin masa depan dengan pengalaman kerja minimal 2 tahun.',
  'https://www.chevening.org/scholarship/indonesia/',
  '2027-11-05',
  '{"min_ipk": 3.0, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Australia Awards Scholarships (AAS)',
  'Pemerintah Australia (DFAT)',
  'Beasiswa penuh jenjang S2 dan S3 di universitas Australia dengan fokus pembangunan Indonesia.',
  'https://www.australiaawardsindonesia.org/',
  '2027-04-30',
  '{"min_ipk": 2.9, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Fulbright Master''s & Doctoral Degree',
  'AMINEF Indonesia',
  'Beasiswa Pemerintah Amerika Serikat untuk warga negara Indonesia yang ingin menempuh S2 atau S3 di AS.',
  'https://www.aminef.or.id/',
  '2027-02-15',
  '{"min_ipk": 3.0, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Global Korea Scholarship (GKS / KGSP)',
  'Pemerintah Korea Selatan (NIIED)',
  'Beasiswa penuh jenjang S1, S2, dan S3 di Korea Selatan termasuk kelas bahasa Korea selama 1 tahun.',
  'https://www.studyinkorea.go.kr/',
  '2027-03-15',
  '{"min_ipk": 3.0, "berkas": ["ktp", "kk", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'DAAD EPOS Scholarships',
  'DAAD Jerman',
  'Beasiswa penuh jenjang Pascasarjana di Jerman untuk program studi terkait pembangunan berkelanjutan.',
  'https://www.daad.id/',
  '2027-08-31',
  '{"min_ipk": 3.0, "berkas": ["ktp", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Sumsel Cerdas (Contoh Daerah)',
  'Pemerintah Provinsi Sumatera Selatan',
  'Program bantuan pendidikan bagi mahasiswa asal Sumatera Selatan yang menempuh pendidikan tinggi di PTN/PTS.',
  'https://sumselprov.go.id/',
  '2027-07-31',
  '{"min_ipk": 3.0, "max_semester": 6, "daerah": ["Sumsel", "Sumatera Selatan"], "berkas": ["ktp", "kk", "ktm", "transkrip", "sktm"]}'::jsonb,
  'published',
  '2026-12-12'
),
(
  'Beasiswa Jabar Future Leaders (JFLS)',
  'Pemerintah Provinsi Jawa Barat',
  'Beasiswa pendidikan tinggi bagi warga Jawa Barat berprestasi akademik maupun non-akademik di dalam/luar Jawa Barat.',
  'https://beasiswa-jfl.jabarprov.go.id/',
  '2027-07-20',
  '{"min_ipk": 3.0, "daerah": ["Jabar", "Jawa Barat"], "berkas": ["ktp", "kk", "ktm", "transkrip", "sertifikat"]}'::jsonb,
  'published',
  '2026-12-12'
);
