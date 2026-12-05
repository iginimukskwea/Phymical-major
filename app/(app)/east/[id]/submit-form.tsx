"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Download, RefreshCw, Upload } from "lucide-react";
import { submitAnswer } from "../actions";
import { Button } from "@/components/ui/button";
import { formatJst } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import type { EastSubmission } from "@/lib/types";

export function SubmitForm({
  testId,
  submission,
  pdfUrl,
}: {
  testId: string;
  submission: EastSubmission | null;
  pdfUrl: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [replacing, setReplacing] = useState(false);
  const showForm = !submission || replacing;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">解答用紙の提出</h2>

      {submission ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-md">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-900">
            <CheckCircle2 className="size-4 text-gray-500" strokeWidth={1.75} />
            提出済み
          </div>
          <p className="mt-1.5 truncate text-[11px] text-gray-500">
            {submission.file_name || "提出ファイル"}
          </p>
          <p className="tabular text-[11px] text-gray-500">
            {formatJst(submission.submitted_at, true)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={publicFileUrl(submission.file_path)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 text-xs font-medium text-gray-900 transition-colors hover:border-blue-500"
            >
              <Download className="pointer-events-none size-3.5" strokeWidth={1.75} />
              自分の解答を開く
            </a>
            {showForm ? null : (
              <Button
                variant="secondary"
                size="sm"
                className="text-xs"
                onClick={() => setReplacing(true)}
              >
                <RefreshCw className="size-3.5" strokeWidth={1.75} />
                再提出
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {showForm ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              // 失敗しても例外を投げず、返り値の error を表示する
              const result = await submitAnswer(formData);
              if (result.error) {
                setError(result.error);
                return;
              }
              setFileName("");
              setReplacing(false);
            });
          }}
          className="space-y-3"
        >
          <input type="hidden" name="test_id" value={testId} />

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface px-4 py-8 text-center transition-colors hover:border-blue-500 hover:bg-surface-2">
            <Upload className="pointer-events-none size-5 text-gray-500" strokeWidth={1.75} />
            <span className="text-sm font-medium text-gray-900">
              {fileName || "解答用紙を選択"}
            </span>
            <span className="text-[11px] text-gray-500">PDF または画像 (JPG / PNG)</span>
            <input
              type="file"
              name="file"
              accept="application/pdf,image/*"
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

          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="flex-1"
              disabled={pending}
            >
              {pending ? "送信中…" : submission ? "再提出する" : "提出する"}
            </Button>
            {replacing ? (
              <Button
                variant="secondary"
                size="md"
                onClick={() => setReplacing(false)}
                disabled={pending}
              >
                キャンセル
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}

      {pdfUrl ? (
        <p className="text-[11px] leading-relaxed text-gray-500">
          問題は上の「問題 PDF を開く」から閲覧・ダウンロードできます。
        </p>
      ) : null}
    </section>
  );
}
