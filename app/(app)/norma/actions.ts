"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase";

export type ProblemChange = {
  bookId: string;
  problemNumber: number;
  completed: boolean;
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
 * 連続タップされた複数問の変更を1回のリクエストでまとめてDBへ反映する
 */
export async function syncProblemBatch(
  changes: ProblemChange[],
): Promise<ActionResult> {
  if (changes.length === 0) return { error: null };

  try {
    const user = await assertWriter();
    const client = db();

    // 同じ (bookId, problemNumber) の重複があれば最後の操作を優先
    const deduped = new Map<string, ProblemChange>();
    for (const item of changes) {
      if (!Number.isInteger(item.problemNumber) || item.problemNumber < 1) continue;
      deduped.set(`${item.bookId}:${item.problemNumber}`, item);
    }

    const toInsert: { user_id: string; book_id: string; problem_number: number }[] = [];
    const toDeleteByBook = new Map<string, number[]>();

    for (const item of deduped.values()) {
      if (item.completed) {
        toInsert.push({
          user_id: user.id,
          book_id: item.bookId,
          problem_number: item.problemNumber,
        });
      } else {
        const list = toDeleteByBook.get(item.bookId) ?? [];
        list.push(item.problemNumber);
        toDeleteByBook.set(item.bookId, list);
      }
    }

    const tasks: PromiseLike<unknown>[] = [];

    if (toInsert.length > 0) {
      for (let i = 0; i < toInsert.length; i += 500) {
        tasks.push(
          client.from("norma_records").upsert(toInsert.slice(i, i + 500), {
            onConflict: "user_id,book_id,problem_number",
            ignoreDuplicates: true,
          }),
        );
      }
    }

    for (const [bookId, numbers] of toDeleteByBook.entries()) {
      for (let i = 0; i < numbers.length; i += 500) {
        tasks.push(
          client
            .from("norma_records")
            .delete()
            .eq("user_id", user.id)
            .eq("book_id", bookId)
            .in("problem_number", numbers.slice(i, i + 500)),
        );
      }
    }

    await Promise.all(tasks);

    revalidatePath("/home");
    return { error: null };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "記録の保存に失敗しました。",
    };
  }
}

export async function toggleProblem(
  bookId: string,
  problemNumber: number,
): Promise<ActionResult> {
  return syncProblemBatch([{ bookId, problemNumber, completed: true }]);
}

export async function setRange(
  bookId: string,
  from: number,
  to: number,
  completed: boolean,
  totalProblems: number,
): Promise<ActionResult> {
  try {
    const user = await assertWriter();
    const start = Math.max(1, Math.min(from, to));
    const end = Math.min(totalProblems, Math.max(from, to));
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
      return { error: "範囲の指定が正しくありません。" };
    }

    const client = db();

    if (completed) {
      const rows = Array.from({ length: end - start + 1 }, (_, i) => ({
        user_id: user.id,
        book_id: bookId,
        problem_number: start + i,
      }));
      for (let i = 0; i < rows.length; i += 500) {
        await client.from("norma_records").upsert(rows.slice(i, i + 500), {
          onConflict: "user_id,book_id,problem_number",
          ignoreDuplicates: true,
        });
      }
    } else {
      await client
        .from("norma_records")
        .delete()
        .eq("user_id", user.id)
        .eq("book_id", bookId)
        .gte("problem_number", start)
        .lte("problem_number", end);
    }

    revalidatePath("/norma");
    revalidatePath("/home");
    return { error: null };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "一括更新に失敗しました。",
    };
  }
}