"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Download,
  FolderOpen,
  FolderPlus,
  Trash2,
  Upload,
} from "lucide-react";
import { createFolder, deleteLibraryFile, uploadLibraryFile } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/primitives";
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
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">ライブラリー</h1>
          <p className="mt-0.5 text-xs text-ink-faint">
            参考書ごとに PDF を共有できる資料室です。
          </p>
        </div>
        {!readOnly ? (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="px-3" onClick={() => open("folder")}>
              <FolderPlus className="size-4" strokeWidth={1.75} />
              フォルダ
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => open("upload")}
              disabled={folders.length === 0}
            >
              <Upload className="pointer-events-none size-4" strokeWidth={2} />
              投稿
            </Button>
          </div>
        ) : null}
      </div>

      {!readOnly && mode === "folder" ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              try {
                await createFolder(formData);
                setMode(null);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "作成に失敗しました。");
              }
            });
          }}
          className="space-y-3 rounded-lg border border-line-strong bg-surface p-4"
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
      ) : null}

      {!readOnly && mode === "upload" ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              try {
                await uploadLibraryFile(formData);
                setMode(null);
                setFileName("");
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "投稿に失敗しました。");
              }
            });
          }}
          className="space-y-3 rounded-lg border border-line-strong bg-surface p-4"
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

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface px-4 py-7 text-center transition-colors hover:border-gray-400 hover:bg-surface-2">
            <Upload className="pointer-events-none size-5 text-ink-faint" strokeWidth={1.75} />
            <span className="text-sm font-medium text-ink">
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

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? "投稿中…" : "投稿する"}
          </Button>
        </form>
      ) : null}

      {folders.length === 0 ? (
        <EmptyState
          title="参考書フォルダがありません"
          description={
            readOnly
              ? "フォルダが作成されると資料が表示されます。"
              : "まず「フォルダ」から参考書カテゴリを作成してください。"
          }
        />
      ) : (
        <div className="space-y-5">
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
                    "flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors active:scale-[0.98]",
                    active
                      ? "border-line-strong bg-surface-2 text-ink"
                      : "border-line bg-transparent text-ink-muted hover:border-line-strong hover:text-ink",
                  )}
                >
                  <FolderOpen className="size-3.5" strokeWidth={1.75} />
                  {folder.name}
                  <span className="tabular text-[10px] text-ink-faint">
                    {countByFolder.get(folder.id) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {visibleFiles.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-xs text-ink-faint">
              このフォルダにはまだ PDF がありません。
            </p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {visibleFiles.map((file) => {
                const canDelete = !readOnly && (isAdmin || file.uploaded_by === userId);
                return (
                  <li key={file.id} className="flex items-center gap-3 px-1 py-3">
                    <a
                      href={publicFileUrl(file.file_path)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 flex-1 items-center gap-3 transition-opacity hover:opacity-80"
                    >
                      <Download className="pointer-events-none size-4 shrink-0 text-ink-faint" strokeWidth={1.75} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">
                          {file.file_name}
                        </span>
                        <span className="tabular block text-[11px] text-ink-faint">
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
                            try {
                              await deleteLibraryFile(file.id);
                            } catch (caught) {
                              setError(
                                caught instanceof Error ? caught.message : "削除に失敗しました。",
                              );
                            }
                          });
                        }}
                        className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-accent/10 hover:text-accent active:scale-[0.98]"
                      >
                        <Trash2 className="pointer-events-none size-4" strokeWidth={1.75} />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
