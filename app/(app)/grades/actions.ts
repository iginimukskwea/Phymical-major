"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { sendPushNotification } from "@/lib/push";
import { buildStorageKey, db, uploadFile } from "@/lib/supabase";
import { insertRow } from "@/lib/db-compat";

export type ActionResult = { error: string | null };

export async function createGrade(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdmin();
    const userId = String(formData.get("user_id") ?? "");
    const testTitle = String(formData.get("test_title") ?? "").trim();
    const examDate = String(formData.get("exam_date") ?? "");
    const score = Number(formData.get("score"));
    const maxScore = Number(formData.get("max_score") ?? 100);
    const answer = formData.get("answer_pdf") as File | null;
    const model = formData.get("model_pdf") as File | null;

    if (!userId || !testTitle || !examDate) {
      return { error: "対象ユーザー・試験名・実施日を入力してください。" };
    }
    if (!Number.isFinite(score) || score < 0 || !Number.isFinite(maxScore) || maxScore <= 0) {
      return { error: "点数は0以上の数値で入力してください。" };
    }

    let answerPath = "";
    let answerName = "";
    if (answer && answer.size > 0) {
      const result = await uploadFile(
        buildStorageKey(`grades/${userId}`, answer.name),
        answer,
      );
      if (result.error) {
        return { error: `採点済み答案のアップロードに失敗しました: ${result.error}` };
      }
      answerPath = result.path;
      answerName = answer.name;
    }

    let modelPath = "";
    let modelName = "";
    if (model && model.size > 0) {
      const result = await uploadFile(
        buildStorageKey(`grades/${userId}`, model.name),
        model,
      );
      if (result.error) {
        return { error: `模範解答のアップロードに失敗しました: ${result.error}` };
      }
      modelPath = result.path;
      modelName = model.name;
    }

    const { error } = await insertRow(
      "grades",
      {
        user_id: userId,
        test_title: testTitle,
        exam_date: examDate,
        score,
        max_score: maxScore,
        answer_pdf_path: answerPath,
        answer_pdf_name: answerName,
        model_pdf_path: modelPath,
        model_pdf_name: modelName,
      },
      ["answer_pdf_name", "model_pdf_name"],
    );
    if (error) return { error: `成績の登録に失敗しました: ${error.message}` };

    await sendPushNotification({
      title: "【成績帳簿】テストが返却されました",
      body: `${testTitle}（${score} / ${maxScore} 点）`,
      url: "/grades",
      tag: "grade-returned",
      userIds: [userId],
    });

    revalidatePath("/grades");
    revalidatePath("/home");
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "成績の登録に失敗しました。",
    };
  }
}

export async function deleteGrade(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const { error } = await db().from("grades").delete().eq("id", id);
    if (error) return { error: `削除に失敗しました: ${error.message}` };
    revalidatePath("/grades");
    revalidatePath("/home");
    return { error: null };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "削除に失敗しました。" };
  }
}