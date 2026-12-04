"use server";

import { revalidatePath } from "next/cache";
import { requireWriter } from "@/lib/auth";
import { db, safeFileName, uploadFile } from "@/lib/supabase";

export async function createFolder(formData: FormData): Promise<void> {
  const user = await requireWriter();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("フォルダ名を入力してください。");

  const { error } = await db()
    .from("library_folders")
    .insert({ name, created_by: user.id });

  if (error) {
    throw new Error(
      error.code === "23505" ? "同じ名前のフォルダが既にあります。" : error.message,
    );
  }

  revalidatePath("/library");
}

export async function uploadLibraryFile(formData: FormData): Promise<void> {
  const user = await requireWriter();
  const folderId = String(formData.get("folder_id") ?? "");
  const file = formData.get("file") as File | null;

  if (!folderId) throw new Error("フォルダを選択してください。");
  if (!file || file.size === 0) throw new Error("PDF ファイルを選択してください。");

  const uploaded = await uploadFile(
    `library/${folderId}/${Date.now()}-${safeFileName(file.name)}`,
    file,
  );
  if (uploaded.error) throw new Error(`アップロードに失敗: ${uploaded.error}`);

  await db().from("library_files").insert({
    folder_id: folderId,
    file_name: file.name,
    file_path: uploaded.path,
    uploaded_by: user.id,
    uploader_name: user.username,
  });

  revalidatePath("/library");
}

export async function deleteLibraryFile(id: string): Promise<void> {
  const user = await requireWriter();
  const { data } = await db()
    .from("library_files")
    .select("uploaded_by")
    .eq("id", id)
    .maybeSingle();

  if (!data) return;
  const owner = (data as { uploaded_by: string | null }).uploaded_by;
  if (user.role !== "admin" && owner !== user.id) {
    throw new Error("自分が投稿したファイルのみ削除できます。");
  }

  await db().from("library_files").delete().eq("id", id);
  revalidatePath("/library");
}
