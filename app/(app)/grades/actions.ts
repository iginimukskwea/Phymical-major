"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db, safeFileName, uploadFile } from "@/lib/supabase";

export async function createGrade(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = String(formData.get("user_id") ?? "");
  const testTitle = String(formData.get("test_title") ?? "").trim();
  const examDate = String(formData.get("exam_date") ?? "");
  const score = Number(formData.get("score"));
  const maxScore = Number(formData.get("max_score") ?? 100);
  const answer = formData.get("answer_pdf") as File | null;
  const model = formData.get("model_pdf") as File | null;

  if (!userId || !testTitle || !examDate) {
    throw new Error("対象ユーザー・試験名・実施日を入力してください。");
  }
  if (!Number.isFinite(score) || score < 0 || !Number.isFinite(maxScore) || maxScore <= 0) {
    throw new Error("点数は0以上の数値で入力してください。");
  }

  let answerPath = "";
  if (answer && answer.size > 0) {
    const result = await uploadFile(
      `grades/${userId}/${Date.now()}-answer-${safeFileName(answer.name)}`,
      answer,
    );
    if (result.error) throw new Error(`採点済み答案のアップロードに失敗: ${result.error}`);
    answerPath = result.path;
  }

  let modelPath = "";
  if (model && model.size > 0) {
    const result = await uploadFile(
      `grades/${userId}/${Date.now()}-model-${safeFileName(model.name)}`,
      model,
    );
    if (result.error) throw new Error(`模範解答のアップロードに失敗: ${result.error}`);
    modelPath = result.path;
  }

  await db().from("grades").insert({
    user_id: userId,
    test_title: testTitle,
    exam_date: examDate,
    score,
    max_score: maxScore,
    answer_pdf_path: answerPath,
    model_pdf_path: modelPath,
  });

  revalidatePath("/grades");
  revalidatePath("/home");
}

export async function deleteGrade(id: string): Promise<void> {
  await requireAdmin();
  await db().from("grades").delete().eq("id", id);
  revalidatePath("/grades");
  revalidatePath("/home");
}
