-- ============================================================
-- Phymical-major : Supabase schema
-- Supabase Dashboard > SQL Editor > New query に全文貼り付けて実行してください。
-- 何度実行しても安全 (idempotent) になるように書いています。
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. users (独自アカウント管理)
-- ------------------------------------------------------------
create table if not exists public.users (
  id         uuid primary key default gen_random_uuid(),
  username   text not null unique,
  password   text not null,
  role       text not null default 'general'
             check (role in ('admin', 'general', 'guest')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2. notices (お知らせ)
-- ------------------------------------------------------------
create table if not exists public.notices (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null default '',
  category    text not null default '連絡',
  author_id   uuid references public.users(id) on delete set null,
  author_name text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists notices_created_at_idx on public.notices (created_at desc);

-- ------------------------------------------------------------
-- 3. schedules (共有予定)
-- ------------------------------------------------------------
create table if not exists public.schedules (
  id         uuid primary key default gen_random_uuid(),
  date       date not null,
  start_time time,
  end_time   time,
  title      text not null,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists schedules_date_idx on public.schedules (date);

-- ------------------------------------------------------------
-- 4. norma_books / norma_records (ノルマ)
-- ------------------------------------------------------------
create table if not exists public.norma_books (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title          text not null,
  total_problems int  not null check (total_problems > 0),
  sort_order     int  not null default 0
);

create table if not exists public.norma_records (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.users(id) on delete cascade,
  book_id        uuid not null references public.norma_books(id) on delete cascade,
  problem_number int  not null check (problem_number > 0),
  completed_at   timestamptz not null default now(),
  unique (user_id, book_id, problem_number)
);
create index if not exists norma_records_user_idx on public.norma_records (user_id);

-- ------------------------------------------------------------
-- 5. EAST (テスト配信・提出)
-- ------------------------------------------------------------
create table if not exists public.east_tests (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  duration_minutes int  not null check (duration_minutes > 0),
  pdf_path         text not null default '',
  pdf_name         text not null default '',
  created_by       uuid references public.users(id) on delete set null,
  published_at     timestamptz not null default now()
);

create table if not exists public.east_submissions (
  id           uuid primary key default gen_random_uuid(),
  test_id      uuid not null references public.east_tests(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,
  file_path    text not null,
  file_name    text not null default '',
  file_type    text not null default 'pdf' check (file_type in ('pdf', 'image')),
  submitted_at timestamptz not null default now(),
  unique (test_id, user_id)
);
create index if not exists east_submissions_test_idx on public.east_submissions (test_id);

-- ------------------------------------------------------------
-- 6. grades (成績帳簿)
-- ------------------------------------------------------------
create table if not exists public.grades (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  test_title      text not null,
  exam_date       date not null default current_date,
  score           int  not null check (score >= 0),
  max_score       int  not null default 100 check (max_score > 0),
  answer_pdf_path text not null default '',
  answer_pdf_name text not null default '',
  model_pdf_path  text not null default '',
  model_pdf_name  text not null default '',
  created_at      timestamptz not null default now()
);
create index if not exists grades_user_idx on public.grades (user_id, created_at desc);

-- ------------------------------------------------------------
-- 7. learning_contents (学習コンテンツ)
-- ------------------------------------------------------------
create table if not exists public.learning_contents (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  kind        text not null check (kind in ('youtube', 'pdf')),
  youtube_url text not null default '',
  pdf_path    text not null default '',
  pdf_name    text not null default '',
  created_by  uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 8. library_folders / library_files (ライブラリー)
-- ------------------------------------------------------------
create table if not exists public.library_folders (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.library_files (
  id            uuid primary key default gen_random_uuid(),
  folder_id     uuid not null references public.library_folders(id) on delete cascade,
  file_name     text not null,
  file_path     text not null,
  uploaded_by   uuid references public.users(id) on delete set null,
  uploader_name text not null default '',
  created_at    timestamptz not null default now()
);
create index if not exists library_files_folder_idx on public.library_files (folder_id);

-- ============================================================
-- RLS
-- 認証はアプリ側 (Next.js サーバーアクション) で行うため、
-- anon キーからの読み書きを許可しつつ、書き込み権限はアプリ層で制御する。
-- ============================================================
alter table public.users             enable row level security;
alter table public.notices           enable row level security;
alter table public.schedules         enable row level security;
alter table public.norma_books       enable row level security;
alter table public.norma_records     enable row level security;
alter table public.east_tests        enable row level security;
alter table public.east_submissions  enable row level security;
alter table public.grades            enable row level security;
alter table public.learning_contents enable row level security;
alter table public.library_folders   enable row level security;
alter table public.library_files     enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'users','notices','schedules','norma_books','norma_records','east_tests',
    'east_submissions','grades','learning_contents','library_folders','library_files'
  ]
  loop
    -- RLS ポリシーだけでは 401 (permission denied) になるため、
    -- テーブル権限 (GRANT) も必ず付与する。
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    execute format('drop policy if exists app_all on public.%I', t);
    execute format(
      'create policy app_all on public.%I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- ============================================================
-- Storage bucket: app-files
-- ============================================================
insert into storage.buckets (id, name, public)
values ('app-files', 'app-files', true)
on conflict (id) do update set public = true;

drop policy if exists app_files_read   on storage.objects;
drop policy if exists app_files_write  on storage.objects;
drop policy if exists app_files_update on storage.objects;
drop policy if exists app_files_delete on storage.objects;

create policy app_files_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'app-files');

create policy app_files_write on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'app-files');

create policy app_files_update on storage.objects
  for update to anon, authenticated using (bucket_id = 'app-files');

create policy app_files_delete on storage.objects
  for delete to anon, authenticated using (bucket_id = 'app-files');

-- ============================================================
-- Seed : 参考書 5 冊
-- ============================================================
insert into public.norma_books (slug, title, total_problems, sort_order) values
  ('seminar-physics',  'セミナー物理',            633, 1),
  ('seminar-chemistry','セミナー化学',            677, 2),
  ('sigma-basic-bio',  'σ基本問題集 生物基礎',    118, 3),
  ('sigma-bio',        'σ基本問題集 生物',        246, 4),
  ('essence-physics',  '物理のエッセンス',        357, 5)
on conflict (slug) do update
  set title = excluded.title,
      total_problems = excluded.total_problems,
      sort_order = excluded.sort_order;

-- ============================================================
-- Seed : 初期アカウント 12 件
-- ============================================================
insert into public.users (username, password, role) values
  ('Mr.F', 'PC',           'admin'),
  ('IR',   'kaiseigakuen', 'general'),
  ('UI''', 'kaiseigakuen', 'general'),
  ('OR',   'kaiseigakuen', 'general'),
  ('OT',   'kaiseigakuen', 'general'),
  ('TT',   'kaiseigakuen', 'general'),
  ('KK',   'kaiseigakuen', 'general'),
  ('OK''', 'kaiseigakuen', 'general'),
  ('UT',   'kaiseigakuen', 'general'),
  ('IK',   'kaiseigakuen', 'general'),
  ('SR''', 'kaiseigakuen', 'general'),
  ('ZZ',   'kaiseigakuen', 'guest')
on conflict (username) do update
  set password = excluded.password,
      role     = excluded.role;

-- ============================================================
-- 初期データ (空の DB でホーム画面が寂しくならないように)
-- ============================================================
insert into public.notices (title, body, category, author_name)
select 'Phymical-major へようこそ',
       'このアプリではノルマ進捗・お知らせ・テスト配信・成績帳簿をまとめて確認できます。左のメニューから各機能へ移動してください。',
       '連絡', 'Mr.F'
where not exists (select 1 from public.notices);

insert into public.schedules (date, start_time, end_time, title)
select current_date, '18:00'::time, '20:00'::time, '定期ミーティング'
where not exists (select 1 from public.schedules);

-- ============================================================
-- 便利ビュー : ユーザー別 累計完了問題数
-- ============================================================
create or replace view public.norma_totals as
select u.id as user_id,
       u.username,
       u.role,
       coalesce(count(r.id), 0)::int as total_completed
from public.users u
left join public.norma_records r on r.user_id = u.id
group by u.id, u.username, u.role;

-- ビューはテーブル権限を継承しないため、明示的に GRANT が必要。
grant select on public.norma_totals to anon, authenticated;
