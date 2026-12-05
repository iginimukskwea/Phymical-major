"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { buildStorageKey, db, uploadFile } from "@/lib/supabase";
import { insertRow } from "@/lib/db-compat";

export type ActionResult = { error: string | null };

/**
 * Supabase Storage はキーに ASCII しか許さないため、保存キーは
 * buildStorageKey で「タイムスタンプ + UUID + 拡張子」に変換する。
 * 元の日本語ファイル名は DB (pdf_name / file_name) に保持する。
 *
 * 失敗時は throw せず error を返す。throw すると Server Action が
 * 例外として扱われ、本番ビルドでは React #441 になるため。
 */
export async function createTest(formData: FormData): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const title = String(formData.get("title") ?? "").trim();
    const duration = Number(formData.get("duration_minutes"));
    const pdf = formData.get("pdf") as File | null;

    if (!title) return { error: "テストタイトルを入力してください。" };
    if (!Number.isFinite(duration) || duration <= 0) {
      return { error: "制限時間は1分以上で入力してください。" };
    }
    if (!pdf || pdf.size === 0) return { error: "問題PDFを選択してください。" };

    const uploaded = await uploadFile(
      buildStorageKey("east/tests", pdf.name),
      pdf,
    );
    if (uploaded.error) {
      return { error: `問題PDFのアップロードに失敗しました: ${uploaded.error}` };
    }

    const { error } = await insertRow(
      "east_tests",
      {
        title,
        duration_minutes: duration,
        pdf_path: uploaded.path,
        pdf_name: pdf.name,
        created_by: admin.id,
      },
      ["pdf_name"],
    );
    if (error) {
      return { error: `テストの登録に失敗しました: ${error.message}` };
    }

    revalidatePath("/east");
    revalidatePath("/home");
    return { error: null };
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "テストの配信に失敗しました。",
    };
  }
}

export async function deleteTest(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const { error } = await db().from("east_tests").delete().eq("id", id);
    if (error) return { error: `削除に失敗しました: ${error.message}` };
    revalidatePath("/east");
    return { error: null };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "削除に失敗しました。" };
  }
}

export async function submitAnswer(formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "general") {
      return { error: "解答を提出できるのは一般ユーザーのみです。" };
    }

    const testId = String(formData.get("test_id") ?? "");
    const file = formData.get("file") as File | null;
    if (!testId) return { error: "テストが指定されていません。" };
    if (!file || file.size === 0) return { error: "解答ファイルを選択してください。" };

    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const isImage = file.type.startsWith("image/");
    if (!isPdf && !isImage) {
      return { error: "PDF または画像ファイルを選択してください。" };
    }

    const uploaded = await uploadFile(
      buildStorageKey(`east/submissions/${testId}`, file.name),
      file,
    );
    if (uploaded.error) {
      return { error: `解答用紙のアップロードに失敗しました: ${uploaded.error}` };
    }

    const { error } = await db().from("east_submissions").upsert(
      {
        test_id: testId,
        user_id: user.id,
        file_path: uploaded.path,
        file_name: file.name,
        file_type: isPdf ? "pdf" : "image",
        submitted_at: new Date().toISOString(),
      },
      { onConflict: "test_id,user_id" },
    );
    if (error) return { error: `提出の登録に失敗しました: ${error.message}` };

    revalidatePath("/east");
    revalidatePath(`/east/${testId}`);
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "提出に失敗しました。",
    };
  }
}
