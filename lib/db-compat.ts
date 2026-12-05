import "server-only";
import { db } from "./supabase";

/**
 * PostgREST が「列が存在しない」で失敗したか判定する。
 * 例: Could not find the 'pdf_name' column of 'east_tests' in the schema cache
 */
export function isMissingColumnError(message: string | undefined): boolean {
  if (!message) return false;
  return /column .* does not exist|Could not find the '.*' column/i.test(message);
}

/**
 * 行を insert する。省略可能なカラムが DB に未作成だった場合は、
 * そのカラムを落として 1 度だけ再試行する。
 *
 * コードのデプロイとマイグレーション実行は同時ではないため、
 * 未マイグレーション環境でも機能が止まらないようにするための保険。
 * マイグレーション済みなら最初の insert で成功し、再試行は走らない。
 */
export async function insertRow(
  table: string,
  row: Record<string, unknown>,
  optionalColumns: string[] = [],
): Promise<{ error: { message?: string } | null }> {
  const first = await db().from(table).insert(row);
  if (!first.error) return { error: null };

  const missing = optionalColumns.filter((col) =>
    isMissingColumnError(first.error.message) &&
    (first.error.message ?? "").includes(`'${col}'`),
  );

  if (missing.length === 0) return { error: first.error };

  const stripped = { ...row };
  for (const col of missing) delete stripped[col];

  const retry = await db().from(table).insert(stripped);
  return { error: retry.error ?? null };
}
