"use client";

import { useState, useTransition } from "react";
import { Clapperboard, Download, Plus, Trash2, Upload } from "lucide-react";
import { createContent, deleteContent } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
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
    <div className="space-y-4">
      <PageTitle
        icon={Clapperboard}
        title="学習コンテンツ"
        subtitle="動画と PDF の教材を視聴できます。"
        action={
          isAdmin ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setOpen((value) => !value);
                setError(null);
              }}
            >
              <Plus className="pointer-events-none size-4" strokeWidth={2.5} />
              {open ? "閉じる" : "追加"}
            </Button>
          ) : null
        }
      />

      {isAdmin && open ? (
        <Panel>
          <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              const result = await createContent(formData);
              if (result.error) {
                setError(result.error);
                return;
              }
              setOpen(false);
            });
          }}
          className="space-y-4 px-4 py-4"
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
              <span className="block text-xs font-bold text-gray-600">PDF ファイル</span>
              <input
                type="file"
                name="pdf"
                accept="application/pdf"
                className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-600 transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-blue-700 hover:border-blue-500"
              />
            </div>
          )}

          {error ? (
            <p className="text-xs font-bold text-accent" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            <Upload className="pointer-events-none size-4" strokeWidth={2.5} />
            {pending ? "追加中…" : "追加する"}
          </Button>
          </form>
        </Panel>
      ) : null}

      {contents.length === 0 ? (
        <Panel>
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            {isAdmin
              ? "YouTube の限定公開 URL または PDF を登録できます。"
              : "Mr.F が教材を配信するとここに表示されます。"}
          </p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {contents.map((content) => (
            <Panel key={content.id}>
              <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Pill tone={content.kind === "youtube" ? "red" : "blue"}>
                      {content.kind === "youtube" ? "動画" : "PDF"}
                    </Pill>
                    <span className="tabular text-[11px] font-bold text-gray-400">
                      {formatJst(content.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-gray-900">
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
                        const result = await deleteContent(content.id);
                        if (result.error) setError(result.error);
                      });
                    }}
                    className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="pointer-events-none size-4" strokeWidth={2} />
                  </button>
                ) : null}
              </div>

              <div className="p-3">
                {content.kind === "youtube" ? (
                  embeds[content.id] ? (
                    <div className="overflow-hidden rounded-lg border border-gray-200 bg-black">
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
                    <p className="text-[11px] text-gray-400">
                      URL を解釈できませんでした: {content.youtube_url}
                    </p>
                  )
                ) : (
                  <a
                    href={publicFileUrl(content.pdf_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                  >
                    <Download className="pointer-events-none size-4" strokeWidth={2.5} />
                    PDF を開く
                  </a>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
