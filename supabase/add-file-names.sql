-- ============================================================
-- ファイル名カラム追加 (元の日本語ファイル名を保持する)
--
-- Storage のキーは ASCII のみ許可されるため、保存パスは
-- 「タイムスタンプ + UUID + 拡張子」に変更した (アプリ側で対応済み)。
-- 表示用の元ファイル名は以下のカラムに保存する。
--
-- Supabase Dashboard > SQL Editor に貼り付けて実行してください。
-- 何度実行しても安全です。
-- ============================================================

alter table public.east_tests
  add column if not exists pdf_name text not null default '';

alter table public.grades
  add column if not exists answer_pdf_name text not null default '',
  add column if not exists model_pdf_name  text not null default '';

alter table public.learning_contents
  add column if not exists pdf_name text not null default '';
