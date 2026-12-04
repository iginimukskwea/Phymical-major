"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase";

async function assertWriter() {
  const user = await requireUser();
  if (user.role === "guest") throw new Error("閲覧専用アカウントは記録を変更できません。");
  return user;
}

export async function toggleProblem(bookId: string, problemNumber: number) {
  const user = await assertWriter();
  const client = db();

  const { data: existing } = await client
    .from("norma_records")
    .select("id")
    .eq("user_id", user.id)
    .eq("book_id", bookId)
    .eq("problem_number", problemNumber)
    .maybeSingle();

  if (existing) {
    await client.from("norma_records").delete().eq("id", existing.id);
  } else {
    await client
      .from("norma_records")
      .insert({ user_id: user.id, book_id: bookId, problem_number: problemNumber });
  }

  revalidatePath("/norma");
  revalidatePath("/home");
}

export async function setRange(
  bookId: string,
  from: number,
  to: number,
  completed: boolean,
  totalProblems: number,
) {
  const user = await assertWriter();
  const start = Math.max(1, Math.min(from, to));
  const end = Math.min(totalProblems, Math.max(from, to));
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
    throw new Error("範囲の指定が正しくありません。");
  }

  const client = db();
  const numbers = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  if (completed) {
    const rows = numbers.map((problem_number) => ({
      user_id: user.id,
      book_id: bookId,
      problem_number,
    }));
    for (let i = 0; i < rows.length; i += 500) {
      await client
        .from("norma_records")
        .upsert(rows.slice(i, i + 500), {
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
}
