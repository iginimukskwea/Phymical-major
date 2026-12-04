import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY ?? "";
export const BUCKET = process.env.SUPABASE_BUCKET ?? "app-files";

/**
 * サーバー専用クライアント。
 * - ログイン状態はアプリ独自のセッション Cookie で管理するため Supabase の
 *   セッション永続化は無効化している。
 * - anon キーはクライアントへ公開しない (NEXT_PUBLIC_ を付けない)。
 */
export function db(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function storageClient() {
  return db().storage.from(BUCKET);
}

export async function uploadFile(
  path: string,
  file: File,
): Promise<{ path: string; error: string | null }> {
  if (!file || file.size === 0) return { path: "", error: "ファイルが選択されていません" };
  const { error } = await storageClient().upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: true,
  });
  if (error) return { path: "", error: error.message };
  return { path, error: null };
}

const PAGE_SIZE = 1000;

/**
 * PostgREST は 1 リクエスト最大 1000 行しか返さない。
 * 全件が必要なクエリは range で分割取得する。
 */
export async function pagedSelect<T>(
  build: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < 200_000; from += PAGE_SIZE) {
    const { data } = await build(from, from + PAGE_SIZE - 1);
    if (!data || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}

export function safeFileName(name: string): string {
  const base = name.normalize("NFKC").replace(/[\\/:*?"<>|#%\s]+/g, "_");
  return base.slice(-120) || "file";
}
