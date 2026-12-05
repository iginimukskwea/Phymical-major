"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Download,
  FolderOpen,
  FolderPlus,
  Library,
  Trash2,
  Upload,
} from "lucide-react";
import {
  createFolder,
  createLibraryUploadUrl,
  deleteLibraryFile,
  registerLibraryFile,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageTitle, Panel } from "@/components/ui/panel";
import { formatJst } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { LibraryFile, LibraryFolder } from "@/lib/types";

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
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");

  const activeId = folders.some((folder) => folder.id === selected)
    ? selected
    : (folders[0]?.id ?? "");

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
  };

  return (
    <div className="space-y-4">
      <PageTitle
        icon={Library}
        title="ライブラリー"
        subtitle="参考書ごとに PDF を共有できる資料室です。"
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

      {!readOnly && mode === "folder" ? (
        <Panel>
          <form
            action={async (formData: FormData) => {
              setError(null);
              startTransition(async () => {
                const result = await createFolder(formData);
                if (result.error) {
                  setError(result.error);
                  return;
                }
                setMode(null);
              });
            }}
            className="space-y-3 px-4 py-4"
          >
            <Field label="新しい参考書フォルダ名">
              <Input name="name" required maxLength={80} placeholder="例: 重要問題集 物理" />
            </Field>
            {error ? (
              <p className="text-xs font-medium text-accent" role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" variant="primary" size="sm" disabled={pending}>
              {pending ? "作成中…" : "作成"}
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
                // 1. 署名付きURLを取得
                const prep = await createLibraryUploadUrl(folderId, file.name);
                if (prep.error !== null) {
                  setError(prep.error);
                  return;
                }

                // 2. ブラウザから Supabase Storage へ直接アップロード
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

                // 3. DB にメタデータを登録して画面を更新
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

      {folders.length === 0 ? (
        <Panel>
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            {readOnly
              ? "フォルダが作成されると資料が表示されます。"
              : "まず「フォルダ」から参考書カテゴリを作成してください。"}
          </p>
        </Panel>
      ) : (
        <div className="space-y-3">
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {folders.map((folder) => {
              const active = folder.id === activeId;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setSelected(folder.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm transition-colors",
                    active
                      ? "bg-blue-600 text-white"
                      : "border border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:text-blue-700",
                  )}
                >
                  <FolderOpen
                    className={cn(
                      "pointer-events-none size-3.5",
                      active ? "text-white" : "text-blue-600",
                    )}
                    strokeWidth={2.2}
                  />
                  {folder.name}
                  <span
                    className={cn(
                      "tabular inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold",
                      active ? "bg-white/25 text-white" : "bg-gray-100 text-gray-600",
                    )}
                  >
                    {countByFolder.get(folder.id) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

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
      )}
    </div>
  );
}