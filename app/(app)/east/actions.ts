"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { db, safeFileName, uploadFile } from "@/lib/supabase";

export async function createTest(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const duration = Number(formData.get("duration_minutes"));
  const pdf = formData.get("pdf") as File | null;

  if (!title) throw new Error("テストタイトルを入力してください。");
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("制限時間は1分以上で入力してください。");
  }
  if (!pdf || pdf.size === 0) throw new Error("問題PDFを選択してください。");

  const uploaded = await uploadFile(
    `east/tests/${Date.now()}-${safeFileName(pdf.name)}`,
    pdf,
  );
  if (uploaded.error) throw new Error(`アップロードに失敗: ${uploaded.error}`);

  await db().from("east_tests").insert({
    title,
    duration_minutes: duration,
    pdf_path: uploaded.path,
    created_by: admin.id,
  });

  revalidatePath("/east");
  revalidatePath("/home");
}

export async function deleteTest(id: string): Promise<void> {
  await requireAdmin();
  await db().from("east_tests").delete().eq("id", id);
  revalidatePath("/east");
}

export async function submitAnswer(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (user.role !== "general") {
    throw new Error("解答を提出できるのは一般ユーザーのみです。");
  }

  const testId = String(formData.get("test_id") ?? "");
  const file = formData.get("file") as File | null;
  if (!testId) throw new Error("テストが指定されていません。");
  if (!file || file.size === 0) throw new Error("解答ファイルを選択してください。");

  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImage = file.type.startsWith("image/");
  if (!isPdf && !isImage) {
    throw new Error("PDF または画像ファイルを選択してください。");
  }

  const uploaded = await uploadFile(
    `east/submissions/${testId}/${user.id}-${Date.now()}-${safeFileName(file.name)}`,
    file,
  );
  if (uploaded.error) throw new Error(`アップロードに失敗: ${uploaded.error}`);

  await db().from("east_submissions").upsert(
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

  revalidatePath("/east");
  revalidatePath(`/east/${testId}`);
}
