import "server-only";
import { cache } from "react";
import { db } from "./supabase";
import { normaQuota } from "./norma";
import type { DisplayTitle } from "./auth";
import type { RankingEntry, User, UserRole } from "./types";

type TotalRow = { user_id: string; username: string; role: UserRole; total_completed: number };

/**
 * ランキング対象 = Mr.F + 一般ユーザー10名 (計11名)。ZZ(guest) は除外。
 * 累計完了問題数は norma_totals ビューで集計する（1000行上限の影響を受けない）。
 *
 * cache() により、同じリクエスト内で layout と page が呼んでも
 * Supabase へのリクエストは 1 回だけになる。
 */
export const getRanking = cache(async (): Promise<RankingEntry[]> => {
  const { data, error } = await db()
    .from("norma_totals")
    .select("user_id, username, role, total_completed")
    .neq("role", "guest");

  if (error || !data) return [];

  const quota = normaQuota();

  return (data as TotalRow[])
    .map((row) => ({
      userId: row.user_id,
      username: row.username,
      role: row.role,
      total: Number(row.total_completed ?? 0),
    }))
    .sort((a, b) => b.total - a.total || a.username.localeCompare(b.username, "ja"))
    .map((entry, index) => {
      const rank = index + 1;
      return {
        ...entry,
        rank,
        title: rank === 1 ? "部長" : rank === 2 ? "副部長" : null,
        belowQuota: entry.total < quota,
      };
    });
});

export async function getRankingEntry(userId: string): Promise<RankingEntry | null> {
  const ranking = await getRanking();
  return ranking.find((entry) => entry.userId === userId) ?? null;
}

/** 役職ラベル。最高権限者は常に「最高権限者」、それ以外はランキング順位で決まる。 */
export function titleFor(user: Pick<User, "role">, entry: RankingEntry | null): DisplayTitle {
  if (user.role === "admin") return "最高権限者";
  if (user.role === "guest") return "閲覧専用";
  if (entry?.rank === 1) return "部長";
  if (entry?.rank === 2) return "副部長";
  return "一般";
}

/** お知らせ投稿権限 = Mr.F または ランキング1位(部長)。 */
export function canPostNotice(
  user: Pick<User, "role">,
  entry: RankingEntry | null,
): boolean {
  if (user.role === "guest") return false;
  return user.role === "admin" || entry?.rank === 1;
}

export const TITLE_STYLE: Record<DisplayTitle, string> = {
  最高権限者: "border-accent/30 bg-accent/5 text-accent",
  部長: "border-amber-300 bg-amber-50 text-amber-700",
  副部長: "border-gray-300 bg-gray-100 text-gray-700",
  一般: "border-line-strong bg-surface-2 text-ink-muted",
  閲覧専用: "border-line-strong bg-surface-2 text-ink-faint",
};
