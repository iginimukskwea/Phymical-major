-- ============================================================
-- 権限修正 (GRANT) : 既存テーブルに対して実行する追加パッチ
-- 症状: "permission denied for table xxx" / HTTP 401
-- 原因: RLS ポリシーはあるが、テーブル権限 (GRANT) が未付与。
-- SQL Editor にこの全文を貼り付けて Run してください。
-- ============================================================

grant usage on schema public to anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'users','notices','schedules','norma_books','norma_records','east_tests',
    'east_submissions','grades','learning_contents','library_folders','library_files'
  ]
  loop
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
  end loop;
end $$;

grant select on public.norma_totals to anon, authenticated;

-- Storage バケットの存在確認と作成 (未作成の場合のみ)
insert into storage.buckets (id, name, public)
values ('app-files', 'app-files', true)
on conflict (id) do update set public = true;

-- Storage のポリシー (未作成の場合のみ有効になる)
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
