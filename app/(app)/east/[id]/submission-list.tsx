"use client";

import { Download, FileImage, FileText } from "lucide-react";
import { formatJst } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import { Badge } from "@/components/ui/primitives";
import type { EastSubmission } from "@/lib/types";

export function SubmissionList({
  submissions,
  userNames,
  pendingNames,
}: {
  submissions: EastSubmission[];
  userNames: Record<string, string>;
  pendingNames: string[];
}) {
  return (
    <div className="space-y-4">
      {submissions.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-xs text-ink-faint">
          まだ提出はありません。
        </p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {submissions.map((submission) => (
            <li key={submission.id} className="flex items-center gap-3 px-1 py-3">
              {submission.file_type === "pdf" ? (
                <FileText className="pointer-events-none size-4 shrink-0 text-ink-faint" strokeWidth={1.75} />
              ) : (
                <FileImage className="pointer-events-none size-4 shrink-0 text-ink-faint" strokeWidth={1.75} />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  {userNames[submission.user_id] ?? "不明なユーザー"}
                </span>
                <span className="tabular block truncate text-[11px] text-ink-faint">
                  {submission.file_name || "提出ファイル"} ·{" "}
                  {formatJst(submission.submitted_at, true)}
                </span>
              </span>
              <a
                href={publicFileUrl(submission.file_path)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${userNames[submission.user_id] ?? ""} の解答をダウンロード`}
                className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface-2 text-ink-muted transition-colors hover:border-gray-400 hover:text-ink active:scale-[0.98]"
              >
                <Download className="pointer-events-none size-4" strokeWidth={1.75} />
              </a>
            </li>
          ))}
        </ul>
      )}

      {pendingNames.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-ink-faint">未提出:</span>
          {pendingNames.map((name) => (
            <Badge key={name} tone="accent">
              {name}
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
