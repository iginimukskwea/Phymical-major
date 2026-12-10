"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase";

export type ProblemChange = {
  bookId: string;
  problemNumber: number;
  laps: number;
  isWeak: boolean;
};

export type ActionResult = {
  error: string | null;
};

async function assertWriter() {
  const user = await requireUser();
  if (user.role === "guest") {
    throw new Error("閲覧専用アカウントは記録を変更できません。");
  }
  return user;
}

/**
 * 複数問の周回数・苦手フラグを1回のバッチでDBへ反映する
 * laps <= 0 の問題はレコードを削除（未完了扱い）にする
 */
export async function syncProblemBatch(
  changes: ProblemChange[],
): Promise<ActionResult> {
  if (changes.length === 0) return { error: null };

  try {
    const user = await assertWriter();
    const client = db();

    const deduped: { [key: string]: ProblemChange } = {};
    for (const item of changes) {
      if (!Number.isInteger(item.problemNumber) || item.problemNumber < 1) continue;
      deduped[`${item.bookId}:${item.problemNumber}`] = item;
    }

    const toUpsert: {
      user_id: string;
      book_id: string;
      problem_number: number;
      laps: number;
      is_weak: boolean;
    }[] = [];
    const toDeleteByBook: { [bookId: string]: number[] } = {};

    for (const item of Object.values(deduped)) {
      const safeLaps = Math.max(0, Math.floor(item.laps));
      if (safeLaps >= 1) {
        toUpsert.push({
          user_id: user.id,
          book_id: item.bookId,
          problem_number: item.problemNumber,
          laps: safeLaps,
          is_weak: Boolean(item.isWeak),
        });
      } else {
        if (!toDeleteByBook[item.bookId]) {
          toDeleteByBook[item.bookId] = [];
        }
        toDeleteByBook[item.bookId].push(item.problemNumber);
      }
    }

    for (let i = 0; i < toUpsert.length; i += 500) {
      const { error } = await client
        .from("norma_records")
        .upsert(toUpsert.slice(i, i + 500), {
          onConflict: "user_id,book_id,problem_number",
        });
      if (error) {
        if (error.message.includes("laps") || error.message.includes("is_weak")) {
          return {
            error:
              "データベースに列が追加されていません。SupabaseのSQL EditorでSTEP 1のSQLを実行してください。",
          };
        }
        return { error: `記録の保存に失敗しました: ${error.message}` };
      }
    }

    for (const [bookId, numbers] of Object.entries(toDeleteByBook)) {
      for (let i = 0; i < numbers.length; i += 500) {
        const { error } = await client
          .from("norma_records")
          .delete()
          .eq("user_id", user.id)
          .eq("book_id", bookId)
          .in("problem_number", numbers.slice(i, i + 500));
        if (error) {
          return { error: `解除の保存に失敗しました: ${error.message}` };
        }
      }
    }

    revalidatePath("/home");
    return { error: null };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "記録の保存に失敗しました。",
    };
  }
}

export async function setRange(
  bookId: string,
  from: number,
  to: number,
  completed: boolean,
  totalProblems: number,
): Promise<ActionResult> {
  const start = Math.max(1, Math.min(from, to));
  const end = Math.min(totalProblems, Math.max(from, to));
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
    return { error: "範囲の指定が正しくありません。" };
  }
  const changes: ProblemChange[] = [];
  for (let n = start; n <= end; n++) {
    changes.push({
      bookId,
      problemNumber: n,
      laps: completed ? 1 : 0,
      isWeak: false,
    });
  }
  return syncProblemBatch(changes);
}