"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  Camera,
  Download,
  Folder,
  FolderOpen,
  FolderPlus,
  ImagePlus,
  Library,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createFolder,
  createFolderCoverUploadUrl,
  createLibraryUploadUrl,
  deleteLibraryFile,
  registerLibraryFile,
  updateFolderCover,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageTitle, Panel } from "@/components/ui/panel";
import { formatJst } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { LibraryFile, LibraryFolder } from "@/lib/types";

async function uploadImageToStorage(file: File): Promise<
  | { error: string }
  | { error: null; path: string }
> {
  if (file.size > 20 * 1024 * 1024) {
    return { error: "画像サイズが大きすぎます（20MB以下にしてください）。" };
  }
  const prep = await createFolderCoverUploadUrl(file.name);
  if (prep.error !== null) {
    return { error: prep.error };
  }

  const uploadBody = new FormData();
  uploadBody.append("cacheControl", "3600");
  uploadBody.append("", file);

  const res = await fetch(prep.signedUrl, {
    method: "PUT",
    body: uploadBody,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return {
      error: `画像の送信に失敗しました（${res.status}）${detail ? `: ${detail}` : ""}`,
    };
  }

  return { error: null, path: prep.path };
}

export function LibraryBoard({
  folders,
  files,
  readOnly,
  isAdmin,
  userId,
}: {
  folders: LibraryFolder[];
  files: LibraryFile[];
  readOnly: boolean;
  isAdmin: boolean;
  userId: string;
}) {
  const [selected, setSelected] = useState<string>(folders[0]?.id ?? "");
  const [mode, setMode] = useState<"upload" | "folder" | null>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [updatingCoverId, setUpdatingCoverId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [newFolderCoverName, setNewFolderCoverName] = useState("");
  const [newFolderCoverPreview, setNewFolderCoverPreview] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const coverTargetFolderIdRef = useRef<string | null>(null);

  const activeId = folders.some((folder) => folder.id === selected)
    ? selected
    : (folders[0]?.id ?? "");

  const activeFolder = useMemo(
    () => folders.find((folder) => folder.id === activeId) ?? null,
    [folders, activeId],
  );

  const visibleFiles = useMemo(
    () => files.filter((file) => file.folder_id === activeId),
    [files, activeId],
  );

  const countByFolder = useMemo(() => {
    const map = new Map<string, number>();
    for (const file of files) {
      map.set(file.folder_id, (map.get(file.folder_id) ?? 0) + 1);
    }
    return map;
  }, [files]);

  const open = (next: "upload" | "folder") => {
    setMode((value) => (value === next ? null : next));
    setError(null);
    setFileName("");
    setNewFolderCoverName("");
    if (newFolderCoverPreview) {
      URL.revokeObjectURL(newFolderCoverPreview);
      setNewFolderCoverPreview(null);
    }
  };

  const triggerCoverPicker = (folderId: string) => {
    coverTargetFolderIdRef.current = folderId;
    if (coverInputRef.current) {
      coverInputRef.current.value = "";
      coverInputRef.current.click();
    }
  };

  return (
    <div className="space-y-5">
      <PageTitle
        icon={Library}
        title="ライブラリー"
        subtitle="参考書ごとのフォルダーをタップして資料を確認できます。"
        action={
          !readOnly ? (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="px-3"
                onClick={() => open("folder")}
              >
                <FolderPlus className="pointer-events-none size-4" strokeWidth={2.5} />
                フォルダ
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => open("upload")}
                disabled={folders.length === 0}
              >
                <Upload className="pointer-events-none size-4" strokeWidth={2.5} />
                投稿
              </Button>
            </div>
          ) : null
        }
      />

      {/* 既存フォルダーの表紙画像を差し替えるための隠しファイル入力 */}
      {!readOnly ? (
        <input
          ref={coverInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            const targetFolderId = coverTargetFolderIdRef.current;
            if (!file || !targetFolderId) return;

            setError(null);
            setUpdatingCoverId(targetFolderId);
            try {
              const uploaded = await uploadImageToStorage(file);
              if (uploaded.error !== null) {
                setError(uploaded.error);
                return;
              }
              startTransition(async () => {
                const res = await updateFolderCover(targetFolderId, uploaded.path);
                if (res.error) setError(res.error);
              });
            } catch (caught) {
              setError(
                caught instanceof Error
                  ? caught.message
                  : "画像のアップロードに失敗しました。",
              );
            } finally {
              setUpdatingCoverId(null);
            }
          }}
        />
      ) : null}

      {!readOnly && mode === "folder" ? (
        <Panel>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (uploading || pending) return;
              setError(null);

              const form = event.currentTarget;
              const formData = new FormData(form);
              const name = String(formData.get("name") ?? "").trim();
              const coverFile = formData.get("cover_file") as File | null;

              if (!name) {
                setError("フォルダ名を入力してください。");
                return;
              }

              setUploading(true);
              try {
                let coverPath = "";
                if (coverFile && coverFile.size > 0) {
                  const uploaded = await uploadImageToStorage(coverFile);
                  if (uploaded.error !== null) {
                    setError(uploaded.error);
                    return;
                  }
                  coverPath = uploaded.path;
                }

                const submitData = new FormData();
                submitData.set("name", name);
                submitData.set("cover_image_path", coverPath);

                startTransition(async () => {
                  const result = await createFolder(submitData);
                  if (result.error) {
                    setError(result.error);
                    return;
                  }
                  form.reset();
                  setNewFolderCoverName("");
                  if (newFolderCoverPreview) {
                    URL.revokeObjectURL(newFolderCoverPreview);
                    setNewFolderCoverPreview(null);
                  }
                  setMode(null);
                });
              } finally {
                setUploading(false);
              }
            }}
            className="space-y-3.5 px-4 py-4"
          >
            <Field label="新しい参考書フォルダ名">
              <Input name="name" required maxLength={80} placeholder="例: 重要問題集 物理" />
            </Field>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-gray-700">
                フォルダーに貼る画像（任意・参考書の表紙など）
              </span>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/70 px-3.5 py-3 transition-colors hover:border-amber-500 hover:bg-amber-50">
                {newFolderCoverPreview ? (
                  <img
                    src={newFolderCoverPreview}
                    alt="選択中のカバー画像"
                    className="size-12 shrink-0 rounded-md border border-amber-300 object-cover"
                  />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                    <ImagePlus className="size-5" strokeWidth={2} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-amber-900">
                    {newFolderCoverName || "画像を選択してフォルダーに貼り付ける"}
                  </span>
                  <span className="block text-[11px] text-amber-700">
                    ※ 作成後でもフォルダー右上のカメラボタンから変更できます
                  </span>
                </span>
                <input
                  type="file"
                  name="cover_file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (newFolderCoverPreview) {
                      URL.revokeObjectURL(newFolderCoverPreview);
                    }
                    if (file) {
                      setNewFolderCoverName(file.name);
                      setNewFolderCoverPreview(URL.createObjectURL(file));
                    } else {
                      setNewFolderCoverName("");
                      setNewFolderCoverPreview(null);
                    }
                  }}
                />
              </label>
            </div>

            {error ? (
              <p className="text-xs font-medium text-accent" role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" variant="primary" size="sm" disabled={uploading || pending}>
              {uploading || pending ? "作成中…" : "作成"}
            </Button>
          </form>
        </Panel>
      ) : null}

      {!readOnly && mode === "upload" ? (
        <Panel>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (uploading) return;
              setError(null);

              const form = event.currentTarget;
              const formData = new FormData(form);
              const folderId = String(formData.get("folder_id") ?? "");
              const file = formData.get("file") as File | null;

              if (!folderId) {
                setError("フォルダを選択してください。");
                return;
              }
              if (!file || file.size === 0) {
                setError("PDF ファイルを選択してください。");
                return;
              }
              if (file.size > 50 * 1024 * 1024) {
                setError("ファイルサイズが大きすぎます（50MB以下にしてください）。");
                return;
              }

              setUploading(true);
              try {
                const prep = await createLibraryUploadUrl(folderId, file.name);
                if (prep.error !== null) {
                  setError(prep.error);
                  return;
                }

                const uploadBody = new FormData();
                uploadBody.append("cacheControl", "3600");
                uploadBody.append("", file);

                const storageRes = await fetch(prep.signedUrl, {
                  method: "PUT",
                  body: uploadBody,
                });
                if (!storageRes.ok) {
                  const detail = await storageRes.text().catch(() => "");
                  setError(
                    `PDFの送信に失敗しました（${storageRes.status}）${detail ? `: ${detail}` : ""}`,
                  );
                  return;
                }

                startTransition(async () => {
                  const reg = await registerLibraryFile(folderId, file.name, prep.path);
                  if (reg.error) {
                    setError(reg.error);
                    return;
                  }
                  form.reset();
                  setFileName("");
                  setMode(null);
                });
              } catch (caught) {
                setError(
                  caught instanceof Error
                    ? caught.message
                    : "通信エラーが発生しました。電波状況を確認して再度お試しください。",
                );
              } finally {
                setUploading(false);
              }
            }}
            className="space-y-3 px-4 py-4"
          >
            <Field label="参考書フォルダ">
              <Select name="folder_id" defaultValue={activeId}>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </Select>
            </Field>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 px-4 py-7 text-center transition-colors hover:border-blue-500 hover:bg-blue-100">
              <Upload className="pointer-events-none size-5 text-blue-600" strokeWidth={2.2} />
              <span className="text-sm font-bold text-blue-700">
                {fileName || "PDF を選択"}
              </span>
              <input
                type="file"
                name="file"
                accept="application/pdf"
                required
                className="sr-only"
                onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
              />
            </label>

            {error ? (
              <p className="text-xs font-medium text-accent" role="alert">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" size="sm" disabled={uploading || pending}>
              {uploading || pending ? "投稿中…" : "投稿する"}
            </Button>
          </form>
        </Panel>
      ) : null}

      {error && mode === null ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {folders.length === 0 ? (
        <Panel>
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            {readOnly
              ? "フォルダが作成されると資料が表示されます。"
              : "まず「フォルダ」から参考書カテゴリを作成してください。"}
          </p>
        </Panel>
      ) : (
        <div className="space-y-5">
          {/* エクスプローラー風の大きな四角いフォルダー一覧 */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {folders.map((folder) => {
              const active = folder.id === activeId;
              const count = countByFolder.get(folder.id) ?? 0;
              const coverUrl = folder.cover_image_path
                ? publicFileUrl(folder.cover_image_path)
                : "";
              const isUpdatingThis = updatingCoverId === folder.id;

              return (
                <div key={folder.id} className="group relative flex flex-col">
                  {/* エクスプローラー風の左上見出しタブ（ツメ） */}
                  <div className="flex items-end pl-0.5">
                    <div
                      className={cn(
                        "h-3.5 w-2/5 rounded-t-lg border-x border-t transition-colors",
                        active
                          ? "border-blue-600 bg-amber-400"
                          : "border-amber-400/80 bg-amber-300 group-hover:bg-amber-400",
                      )}
                    />
                  </div>

                  {/* 四角いフォルダー本体 */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-pressed={active}
                    onClick={() => setSelected(folder.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected(folder.id);
                      }
                    }}
                    className={cn(
                      "relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-b-xl rounded-tr-xl border-2 text-left shadow-md transition-all active:scale-[0.98]",
                      active
                        ? "border-blue-600 ring-2 ring-blue-500/40"
                        : "border-amber-400/90 hover:border-amber-500 hover:shadow-lg",
                      coverUrl
                        ? "bg-gray-900"
                        : "bg-gradient-to-b from-amber-200 via-amber-300 to-amber-400",
                    )}
                  >
                    {coverUrl ? (
                      <>
                        {/* フォルダー前面に貼り付けた画像 */}
                        <img
                          src={coverUrl}
                          alt={folder.name}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        {/* フォルダーらしさを残す上部の薄いハイライトライン */}
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-amber-400/85" />
                        {/* テキスト視認用の下部グラデーション */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
                      </>
                    ) : (
                      <>
                        {/* 画像未設定時のエクスプローラー風立体フラップ表現 */}
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-amber-100/60" />
                        <div className="flex h-full flex-col items-center justify-center px-3 pb-7 pt-2">
                          <div className="flex size-12 items-center justify-center rounded-xl bg-amber-500/20 text-amber-900">
                            {active ? (
                              <FolderOpen className="size-7" strokeWidth={2} />
                            ) : (
                              <Folder className="size-7" strokeWidth={2} />
                            )}
                          </div>
                        </div>
                      </>
                    )}

                    {/* 左上：PDF件数バッジ */}
                    <span
                      className={cn(
                        "tabular absolute left-2 top-2 inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-extrabold shadow-sm",
                        coverUrl
                          ? "bg-black/65 text-white backdrop-blur-xs"
                          : "bg-amber-900/15 text-amber-950",
                      )}
                    >
                      {count} 件
                    </span>

                    {/* 下部：フォルダー名（大きく表示） */}
                    <div className="absolute inset-x-0 bottom-0 px-3 py-2.5">
                      <p
                        className={cn(
                          "line-clamp-2 text-sm font-extrabold leading-snug",
                          coverUrl
                            ? "text-white drop-shadow-sm"
                            : "text-amber-950",
                        )}
                      >
                        {folder.name}
                      </p>
                    </div>

                    {isUpdatingThis ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold text-white">
                        画像更新中…
                      </div>
                    ) : null}
                  </div>

                  {/* 右上：画像を貼り付け・変更するボタン（書き込み権限ありの場合） */}
                  {!readOnly ? (
                    <div className="absolute right-2 top-5 z-10 flex items-center gap-1">
                      <button
                        type="button"
                        title="フォルダーに画像を貼る・変更する"
                        aria-label={`${folder.name}の画像を貼る・変更する`}
                        disabled={isUpdatingThis || pending}
                        onClick={(event) => {
                          event.stopPropagation();
                          triggerCoverPicker(folder.id);
                        }}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-gray-800 shadow-md ring-1 ring-black/10 transition-transform hover:scale-105 hover:bg-blue-600 hover:text-white disabled:opacity-40"
                      >
                        <Camera className="size-4" strokeWidth={2.2} />
                      </button>
                      {coverUrl ? (
                        <button
                          type="button"
                          title="貼り付けた画像を外す"
                          aria-label={`${folder.name}の画像を解除`}
                          disabled={isUpdatingThis || pending}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (!confirm(`「${folder.name}」のフォルダー画像を解除しますか？`)) {
                              return;
                            }
                            startTransition(async () => {
                              const res = await updateFolderCover(folder.id, "");
                              if (res.error) setError(res.error);
                            });
                          }}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-md ring-1 ring-black/10 transition-transform hover:scale-105 hover:bg-red-600 hover:text-white disabled:opacity-40"
                        >
                          <X className="size-3.5" strokeWidth={2.5} />
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* 選択中フォルダー内のPDF一覧 */}
          <div className="space-y-2">
            {activeFolder ? (
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <FolderOpen className="size-4 text-amber-600" strokeWidth={2.2} />
                  <h2 className="text-sm font-extrabold text-gray-900">
                    {activeFolder.name}
                  </h2>
                  <span className="tabular text-xs font-bold text-gray-500">
                    （{visibleFiles.length}件）
                  </span>
                </div>
              </div>
            ) : null}

            <Panel>
              {visibleFiles.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-gray-400">
                  このフォルダにはまだ PDF がありません。
                </p>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {visibleFiles.map((file) => {
                    const canDelete = !readOnly && (isAdmin || file.uploaded_by === userId);
                    return (
                      <li key={file.id} className="flex items-center gap-3 px-4 py-3">
                        <a
                          href={publicFileUrl(file.file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-w-0 flex-1 items-center gap-3 transition-opacity hover:opacity-70"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                            <Download
                              className="pointer-events-none size-4 text-blue-600"
                              strokeWidth={2.2}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-gray-900">
                              {file.file_name}
                            </span>
                            <span className="tabular block text-[11px] font-medium text-gray-400">
                              {file.uploader_name} · {formatJst(file.created_at)}
                            </span>
                          </span>
                        </a>
                        {canDelete ? (
                          <button
                            type="button"
                            aria-label="削除"
                            disabled={pending}
                            onClick={() => {
                              if (!confirm(`「${file.file_name}」を削除しますか？`)) return;
                              startTransition(async () => {
                                const result = await deleteLibraryFile(file.id);
                                if (result.error) setError(result.error);
                              });
                            }}
                            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2
                              className="pointer-events-none size-4"
                              strokeWidth={2}
                            />
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}