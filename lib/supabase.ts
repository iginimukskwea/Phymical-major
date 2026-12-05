import "server-only";
import { randomUUID } from "node:crypto";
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

/**
 * 拡張子だけを小文字の英数字で取り出す。
 * 例: "物理_模試(形式指定)-問題_(1).PDF" -> "pdf"
 *     拡張子が無い / 不正 -> ""
 */
export function fileExtension(name: string): string {
  const match = /\.([A-Za-z0-9]{1,10})$/.exec(String(name ?? "").trim());
  return match ? match[1].toLowerCase() : "";
}

/**
 * Supabase Storage 用の保存キーを作る。
 *
 * Storage のキーは ASCII のみ受け付け、日本語などを含むと
 * `InvalidKey` で 400 になる。そのため元のファイル名は使わず、
 * 「タイムスタンプ + UUID + 拡張子」の純粋な英数字キーにする。
 *
 * 例: buildStorageKey("east/tests", "物理_模試.pdf")
 *     -> "east/tests/1796429406924-550e8400-e29b-41d4-a716-446655440000.pdf"
 */
export function buildStorageKey(prefix: string, originalName: string): string {
  const ext = fileExtension(originalName);
  // フォルダ部分も念のため ASCII 安全化する (UUID 前提だが防御的に)
  const safePrefix = String(prefix ?? "")
    .split("/")
    .map((segment) => segment.replace(/[^A-Za-z0-9._-]/g, ""))
    .filter(Boolean)
    .join("/");

  const id = `${Date.now()}-${randomUUID()}`;
  const file = ext ? `${id}.${ext}` : id;
  return safePrefix ? `${safePrefix}/${file}` : file;
}

export type UploadResult =
  | { path: string; error: null }
  | { path: ""; error: string };

export async function uploadFile(
  path: string,
  file: File,
): Promise<UploadResult> {
  if (!file || file.size === 0) {
    return { path: "", error: "ファイルが選択されていません" };
  }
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
