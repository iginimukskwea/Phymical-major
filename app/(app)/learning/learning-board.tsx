"use client";

import { useState, useTransition } from "react";
import { Download, Plus, Trash2, Upload } from "lucide-react";
import { createContent, deleteContent } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatJst } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import type { LearningContent } from "@/lib/types";

export function LearningBoard({
  contents,
  isAdmin,
  embeds,
}: {
  contents: LearningContent[];
  isAdmin: boolean;
  embeds: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"youtube" | "pdf">("youtube");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">学習コンテンツ</h1>
          <p className="mt-0.5 text-xs text-ink-faint">
            動画と PDF の教材を視聴できます。
          </p>
        </div>
        {isAdmin ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setOpen((value) => !value);
              setError(null);
            }}
          >
            <Plus className="pointer-events-none size-4" strokeWidth={2} />
            {open ? "閉じる" : "追加"}
          </Button>
        ) : null}
      </div>

      {isAdmin && open ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              try {
                await createContent(formData);
                setOpen(false);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "追加に失敗しました。");
              }
            });
          }}
          className="space-y-4 rounded-lg border border-line-strong bg-surface p-4"
        >
          <Field label="タイトル">
            <Input name="title" required maxLength={160} placeholder="例: 力学 第1講" />
          </Field>

          <Field label="形式">
            <Select
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as "youtube" | "pdf")}
            >
              <option value="youtube">YouTube 動画</option>
              <option value="pdf">PDF ファイル</option>
            </Select>
          </Field>

          {kind === "youtube" ? (
            <Field label="YouTube URL" hint="限定公開可">
              <Input
                name="youtube_url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </Field>
          ) : (
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-ink-muted">PDF ファイル</span>
              <input
                type="file"
                name="pdf"
                accept="application/pdf"
                className="block w-full cursor-pointer rounded-md border border-line-strong bg-surface px-3 py-2.5 text-xs text-ink-muted transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink hover:border-gray-400"
              />
            </div>
          )}

          {error ? (
            <p className="text-xs font-medium text-accent" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            <Upload className="pointer-events-none size-4" strokeWidth={2} />
            {pending ? "追加中…" : "追加する"}
          </Button>
        </form>
      ) : null}

      {contents.length === 0 ? (
        <EmptyState
          title="学習コンテンツはまだありません"
          description={
            isAdmin
              ? "YouTube の限定公開 URL または PDF を登録できます。"
              : "Mr.F が教材を配信するとここに表示されます。"
          }
        />
      ) : (
        <ul className="space-y-5">
          {contents.map((content) => (
            <li key={content.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">
                      {content.kind === "youtube" ? "動画" : "PDF"}
                    </Badge>
                    <span className="tabular text-[11px] text-ink-faint">
                      {formatJst(content.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium leading-snug text-ink">
                    {content.title}
                  </p>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    disabled={pending}
                    aria-label="削除"
                    onClick={() => {
                      if (!confirm(`「${content.title}」を削除しますか？`)) return;
                      startTransition(async () => {
                        await deleteContent(content.id);
                      });
                    }}
                    className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-accent/10 hover:text-accent active:scale-[0.98]"
                  >
                    <Trash2 className="pointer-events-none size-4" strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>

              {content.kind === "youtube" ? (
                embeds[content.id] ? (
                  <div className="overflow-hidden rounded-lg border border-line bg-black">
                    <iframe
                      src={embeds[content.id]}
                      title={content.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      className="aspect-video w-full"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-ink-faint">
                    URL を解釈できませんでした: {content.youtube_url}
                  </p>
                )
              ) : (
                <a
                  href={publicFileUrl(content.pdf_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-surface-2 px-4 text-sm font-medium text-ink transition-colors hover:border-gray-400 active:scale-[0.98]"
                >
                  <Download className="pointer-events-none size-4" strokeWidth={1.75} />
                  PDF を開く
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
