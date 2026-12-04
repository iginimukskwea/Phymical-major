/**
 * 公開 URL の生成のみを行うクライアント安全なモジュール。
 * anon キーはここでは扱わない (サーバー専用の lib/supabase.ts を参照)。
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const BUCKET = process.env.NEXT_PUBLIC_SUPABASE_BUCKET ?? "app-files";

export function publicFileUrl(path: string): string {
  if (!path) return "";
  const encoded = path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${encoded}`;
}
