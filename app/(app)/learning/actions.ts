"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { buildStorageKey, db, uploadFile } from "@/lib/supabase";
import { insertRow } from "@/lib/db-compat";
import { isYouTubeUrl } from "@/lib/youtube";

export type ActionResult = { error: string | null };

export async function createContent(formData: FormData): Promise<ActionResult> {
  try {
    const admin = await requireAdmin();
    const title = String(formData.get("title") ?? "").trim();
    const kind = String(formData.get("kind") ?? "youtube") === "pdf" ? "pdf" : "youtube";
    const youtubeUrl = String(formData.get("youtube_url") ?? "").trim();
    const pdf = formData.get("pdf") as File | null;

    if (!title) return { error: "タイトルを入力してください。" };

    if (kind === "youtube") {
      if (!isYouTubeUrl(youtubeUrl)) {
        return { error: "YouTube の URL を入力してください。" };
      }
      const { error } = await insertRow(
        "learning_contents",
        {
          title,
          kind,
          youtube_url: youtubeUrl,
          pdf_path: "",
          pdf_name: "",
          created_by: admin.id,
        },
        ["pdf_name"],
      );
      if (error) return { error: `追加に失敗しました: ${error.message}` };
    } else {
      if (!pdf || pdf.size === 0) {
        return { error: "PDF ファイルを選択してください。" };
      }
      // キーは ASCII のみ。元のファイル名は pdf_name に保持する。
      const uploaded = await uploadFile(
        buildStorageKey("learning", pdf.name),
        pdf,
      );
      if (uploaded.error) {
        return { error: `アップロードに失敗しました: ${uploaded.error}` };
      }
      const { error } = await insertRow(
        "learning_contents",
        {
          title,
          kind,
          youtube_url: "",
          pdf_path: uploaded.path,
          pdf_name: pdf.name,
          created_by: admin.id,
        },
        ["pdf_name"],
      );
      if (error) return { error: `追加に失敗しました: ${error.message}` };
    }

    revalidatePath("/learning");
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "追加に失敗しました。",
    };
  }
}

export async function deleteContent(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const { error } = await db().from("learning_contents").delete().eq("id", id);
    if (error) return { error: `削除に失敗しました: ${error.message}` };
    revalidatePath("/learning");
    return { error: null };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "削除に失敗しました。" };
  }
}
