-- ============================================================
-- LAPORAN MAGANG DITJEN KUATHAN KEMHAN RI - SMKN 20 JAKARTA (XI RPL)
-- SUPABASE SCHEMA (BACKWARDS-COMPATIBLE & IDEMPOTENT)
-- ============================================================
-- Jalankan skrip ini di: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- 1. TABEL ANGGOTA MAGANG (MEMBERS)
CREATE TABLE IF NOT EXISTS public.members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    division TEXT NOT NULL,
    build TEXT NOT NULL DEFAULT 'LIGHT',
    sx NUMERIC NOT NULL DEFAULT 1.0,
    sy NUMERIC NOT NULL DEFAULT 1.0,
    aura TEXT NOT NULL DEFAULT '#1b365d',
    skin TEXT NOT NULL DEFAULT '#d9a07a',
    hair TEXT NOT NULL DEFAULT 'buzz',
    hair_color TEXT NOT NULL DEFAULT '#1a1410',
    bio TEXT NOT NULL DEFAULT '',
    password TEXT NOT NULL DEFAULT 'magang2026',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tambahan kolom Profil Siswa (Menu 4 - Tentang Kami) untuk upgrade skema lama
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS nis TEXT NOT NULL DEFAULT '';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS student_class TEXT NOT NULL DEFAULT 'XI RPL';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS major TEXT NOT NULL DEFAULT 'Rekayasa Perangkat Lunak (RPL)';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS school TEXT NOT NULL DEFAULT 'SMK Negeri 20 Jakarta';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS placement TEXT NOT NULL DEFAULT 'Ditjen Kuathan Kementerian Pertahanan RI';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS competencies TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS tools TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS experience TEXT NOT NULL DEFAULT '';
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS social JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. TABEL JURNAL KEGIATAN MAGANG (JOURNALS - 5 KOMPONEN WAJIB)
CREATE TABLE IF NOT EXISTS public.journals (
    id TEXT PRIMARY KEY,
    member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    month INTEGER NOT NULL DEFAULT 1,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    "desc" TEXT NOT NULL,
    result TEXT NOT NULL DEFAULT '',
    photo TEXT NOT NULL DEFAULT 'none',
    status TEXT NOT NULL DEFAULT 'Selesai',
    is_draft BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.journals ADD COLUMN IF NOT EXISTS result TEXT NOT NULL DEFAULT '';
ALTER TABLE public.journals ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT false;

-- 3. TABEL FEATURED PROJECT (PROJECTS)
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY,
    member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    metric TEXT NOT NULL,
    mock TEXT NOT NULL DEFAULT 'web',
    "desc" TEXT NOT NULL,
    tags TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. TABEL BIODATA INSTANSI / PERUSAHAAN (MENU 1)
CREATE TABLE IF NOT EXISTS public.company_profile (
    id TEXT PRIMARY KEY DEFAULT 'ditjen-kuathan',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. TABEL DOKUMENTASI GALERI FOTO & VIDEO (MENU 3)
CREATE TABLE IF NOT EXISTS public.documentations (
    id TEXT PRIMARY KEY DEFAULT 'main',
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) & POLICIES
-- ============================================================
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select members" ON public.members;
CREATE POLICY "Public select members" ON public.members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public insert members" ON public.members;
CREATE POLICY "Public insert members" ON public.members FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public update members" ON public.members;
CREATE POLICY "Public update members" ON public.members FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Public delete members" ON public.members;
CREATE POLICY "Public delete members" ON public.members FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public select journals" ON public.journals;
CREATE POLICY "Public select journals" ON public.journals FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public insert journals" ON public.journals;
CREATE POLICY "Public insert journals" ON public.journals FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public update journals" ON public.journals;
CREATE POLICY "Public update journals" ON public.journals FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Public delete journals" ON public.journals;
CREATE POLICY "Public delete journals" ON public.journals FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public select projects" ON public.projects;
CREATE POLICY "Public select projects" ON public.projects FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public insert projects" ON public.projects;
CREATE POLICY "Public insert projects" ON public.projects FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public update projects" ON public.projects;
CREATE POLICY "Public update projects" ON public.projects FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Public delete projects" ON public.projects;
CREATE POLICY "Public delete projects" ON public.projects FOR DELETE USING (true);

DROP POLICY IF EXISTS "Public all company_profile" ON public.company_profile;
CREATE POLICY "Public all company_profile" ON public.company_profile FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public all documentations" ON public.documentations;
CREATE POLICY "Public all documentations" ON public.documentations FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- REALTIME REPLICATION
-- ============================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['members', 'journals', 'projects', 'company_profile', 'documentations']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;

-- ============================================================
-- AKUN AWAL 5 ANGGOTA MAGANG
-- ============================================================
INSERT INTO public.members (id, name, full_name, nis, role, division, build, sx, sy, aura, skin, hair, hair_color, bio, password)
VALUES
('ahmad', 'Ahmad', 'Ahmad Putra Ramadhan', '14425', 'Web Developer', 'Pengembangan Web', 'HEAVY', 1.24, 1.02, '#1b365d', '#d9a07a', 'curly', '#1a1410', 'Pengembangan website layanan internal.', 'magang2026'),
('abimanyu', 'Abimanyu', 'Abimanyu Wisnu Mukti', '14424', 'Network Admin', 'Jaringan LAN', 'LIGHT', 0.90, 1.00, '#9e2a2b', '#c68b64', 'spike', '#15100c', 'Pengelolaan jaringan LAN dan infrastruktur.', 'magang2026'),
('rafly', 'Rafly', 'Rafly Maulana Ismail', '14452', 'Database Engineer', 'E-Arsip & Database', 'LIGHT', 0.88, 1.00, '#1f5c42', '#e3b48f', 'side', '#1b1511', 'Basis data dan digitalisasi arsip.', 'magang2026'),
('fero', 'Fero', 'Fero Safa Wahyudi', '14436', 'Dashboard Analyst', 'Dashboard & Monitoring', 'LIGHT', 0.90, 1.00, '#7c5319', '#b9805b', 'crop', '#120d0a', 'Analisis data dan dashboard monitoring.', 'magang2026'),
('alfi', 'Alfi', 'Alfi Masrur Kurnianto', '14445', 'UI/UX & Dokumentasi', 'Desain & Laporan', 'LIGHT', 0.88, 1.00, '#4c3f78', '#e0ac86', 'beard', '#1a1410', 'Desain antarmuka UI/UX dan penyusunan laporan.', 'magang2026')
ON CONFLICT (id) DO NOTHING;
