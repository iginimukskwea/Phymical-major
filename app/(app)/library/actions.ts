"use server";

import { revalidatePath } from "next/cache";
import { requireWriter } from "@/lib/auth";
import { buildStorageKey, db, uploadFile } from "@/lib/supabase";

export type ActionResult = { error: string | null };

export async function createFolder(formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    const name = String(formData.get("name") ?? "").trim();
    if (!name) return { error: "フォルダ名を入力してください。" };

    const { error } = await db()
      .from("library_folders")
      .insert({ name, created_by: user.id });

    if (error) {
      return {
        error:
          error.code === "23505"
            ? "同じ名前のフォルダが既にあります。"
            : `フォルダの作成に失敗しました: ${error.message}`,
      };
    }

    revalidatePath("/library");
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "フォルダの作成に失敗しました。",
    };
  }
}

export async function uploadLibraryFile(
  formData: FormData,
): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    const folderId = String(formData.get("folder_id") ?? "");
    const file = formData.get("file") as File | null;

    if (!folderId) return { error: "フォルダを選択してください。" };
    if (!file || file.size === 0) return { error: "PDF ファイルを選択してください。" };

    // キーは ASCII のみ。元のファイル名は file_name に保持する。
    const uploaded = await uploadFile(
      buildStorageKey(`library/${folderId}`, file.name),
      file,
    );
    if (uploaded.error) {
      return { error: `アップロードに失敗しました: ${uploaded.error}` };
    }

    const { error } = await db().from("library_files").insert({
      folder_id: folderId,
      file_name: file.name,
      file_path: uploaded.path,
      uploaded_by: user.id,
      uploader_name: user.username,
    });
    if (error) return { error: `投稿の登録に失敗しました: ${error.message}` };

    revalidatePath("/library");
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "投稿に失敗しました。",
    };
  }
}

export async function deleteLibraryFile(id: string): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    const { data } = await db()
      .from("library_files")
      .select("uploaded_by")
      .eq("id", id)
      .maybeSingle();

    if (!data) return { error: null };
    const owner = (data as { uploaded_by: string | null }).uploaded_by;
    if (user.role !== "admin" && owner !== user.id) {
      return { error: "自分が投稿したファイルのみ削除できます。" };
    }

    const { error } = await db().from("library_files").delete().eq("id", id);
    if (error) return { error: `削除に失敗しました: ${error.message}` };

    revalidatePath("/library");
    return { error: null };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "削除に失敗しました。" };
  }
}
