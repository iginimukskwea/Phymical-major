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
        <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-xs text-gray-500">
          まだ提出はありません。
        </p>
      ) : (
        <ul className="divide-y divide-gray-200 border-y border-gray-200">
          {submissions.map((submission) => (
            <li key={submission.id} className="flex items-center gap-3 px-1 py-3">
              {submission.file_type === "pdf" ? (
                <FileText className="pointer-events-none size-4 shrink-0 text-gray-500" strokeWidth={1.75} />
              ) : (
                <FileImage className="pointer-events-none size-4 shrink-0 text-gray-500" strokeWidth={1.75} />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-gray-900">
                  {userNames[submission.user_id] ?? "不明なユーザー"}
                </span>
                <span className="tabular block truncate text-[11px] text-gray-500">
                  {submission.file_name || "提出ファイル"} ·{" "}
                  {formatJst(submission.submitted_at, true)}
                </span>
              </span>
              <a
                href={publicFileUrl(submission.file_path)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${userNames[submission.user_id] ?? ""} の解答をダウンロード`}
                className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700-muted transition-colors hover:border-blue-500 hover:text-gray-900"
              >
                <Download className="pointer-events-none size-4" strokeWidth={1.75} />
              </a>
            </li>
          ))}
        </ul>
      )}

      {pendingNames.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-gray-500">未提出:</span>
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
