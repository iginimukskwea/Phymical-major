"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db, safeFileName, uploadFile } from "@/lib/supabase";
import { isYouTubeUrl } from "@/lib/youtube";

export async function createContent(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const kind = String(formData.get("kind") ?? "youtube") === "pdf" ? "pdf" : "youtube";
  const youtubeUrl = String(formData.get("youtube_url") ?? "").trim();
  const pdf = formData.get("pdf") as File | null;

  if (!title) throw new Error("タイトルを入力してください。");

  if (kind === "youtube") {
    if (!isYouTubeUrl(youtubeUrl)) throw new Error("YouTube の URL を入力してください。");
    await db().from("learning_contents").insert({
      title,
      kind,
      youtube_url: youtubeUrl,
      pdf_path: "",
      created_by: admin.id,
    });
  } else {
    if (!pdf || pdf.size === 0) throw new Error("PDF ファイルを選択してください。");
    const uploaded = await uploadFile(
      `learning/${Date.now()}-${safeFileName(pdf.name)}`,
      pdf,
    );
    if (uploaded.error) throw new Error(`アップロードに失敗: ${uploaded.error}`);
    await db().from("learning_contents").insert({
      title,
      kind,
      youtube_url: "",
      pdf_path: uploaded.path,
      created_by: admin.id,
    });
  }

  revalidatePath("/learning");
}

export async function deleteContent(id: string): Promise<void> {
  await requireAdmin();
  await db().from("learning_contents").delete().eq("id", id);
  revalidatePath("/learning");
}
