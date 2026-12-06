"use server";

import { revalidatePath } from "next/cache";
import { requireWriter } from "@/lib/auth";
import { BUCKET, buildStorageKey, db, uploadFile } from "@/lib/supabase";

export type ActionResult = { error: string | null };

export type SignedUploadResult =
  | { error: string }
  | { error: null; signedUrl: string; path: string };

export async function createFolder(formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    const name = String(formData.get("name") ?? "").trim();
    const coverImagePath = String(formData.get("cover_image_path") ?? "").trim();
    if (!name) return { error: "フォルダ名を入力してください。" };

    const { error } = await db()
      .from("library_folders")
      .insert({
        name,
        cover_image_path: coverImagePath,
        created_by: user.id,
      });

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

export async function updateFolderCover(
  folderId: string,
  coverImagePath: string,
): Promise<ActionResult> {
  try {
    await requireWriter();
    if (!folderId) return { error: "フォルダが指定されていません。" };

    const { error } = await db()
      .from("library_folders")
      .update({ cover_image_path: coverImagePath })
      .eq("id", folderId);

    if (error) {
      return { error: `フォルダー画像の更新に失敗しました: ${error.message}` };
    }

    revalidatePath("/library");
    return { error: null };
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "フォルダー画像の更新に失敗しました。",
    };
  }
}

/**
 * ブラウザから Supabase Storage へ直接アップロードするための署名付きURLを発行する
 */
export async function createLibraryUploadUrl(
  folderId: string,
  originalFileName: string,
): Promise<SignedUploadResult> {
  try {
    await requireWriter();
    if (!folderId) return { error: "フォルダを選択してください。" };
    if (!originalFileName) return { error: "PDF ファイルを選択してください。" };

    const path = buildStorageKey(`library/${folderId}`, originalFileName);
    const { data, error } = await db()
      .storage
      .from(BUCKET)
      .createSignedUploadUrl(path);

    if (error || !data?.signedUrl) {
      return {
        error: `アップロード準備に失敗しました: ${error?.message ?? "URLを発行できませんでした"}`,
      };
    }

    return { error: null, signedUrl: data.signedUrl, path };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "アップロード準備に失敗しました。",
    };
  }
}

/**
 * フォルダー表紙画像を Storage へ直接アップロードするための署名付きURLを発行する
 */
export async function createFolderCoverUploadUrl(
  originalFileName: string,
): Promise<SignedUploadResult> {
  try {
    await requireWriter();
    if (!originalFileName) return { error: "画像ファイルを選択してください。" };

    const path = buildStorageKey("library/covers", originalFileName);
    const { data, error } = await db()
      .storage
      .from(BUCKET)
      .createSignedUploadUrl(path);

    if (error || !data?.signedUrl) {
      return {
        error: `画像の準備に失敗しました: ${error?.message ?? "URLを発行できませんでした"}`,
      };
    }

    return { error: null, signedUrl: data.signedUrl, path };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "画像の準備に失敗しました。",
    };
  }
}

/**
 * Storage へのアップロード完了後、DB にメタデータのみ登録する
 */
export async function registerLibraryFile(
  folderId: string,
  fileName: string,
  filePath: string,
): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    if (!folderId || !fileName || !filePath) {
      return { error: "登録情報が不足しています。" };
    }

    const { error } = await db().from("library_files").insert({
      folder_id: folderId,
      file_name: fileName,
      file_path: filePath,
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

export async function uploadLibraryFile(
  formData: FormData,
): Promise<ActionResult> {
  try {
    const user = await requireWriter();
    const folderId = String(formData.get("folder_id") ?? "");
    const file = formData.get("file") as File | null;

    if (!folderId) return { error: "フォルダを選択してください。" };
    if (!file || file.size === 0) return { error: "PDF ファイルを選択してください。" };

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