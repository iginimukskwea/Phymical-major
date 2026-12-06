import { NoticeReadMarker } from "@/components/notice-read-marker";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getNotice } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Panel, Pill } from "@/components/ui/panel";
import { DeleteNotice } from "./delete-notice";

export const metadata: Metadata = { title: "お知らせ" };

function noticeTone(category: string): "red" | "green" | "blue" | "amber" | "gray" {
  if (category === "重要") return "red";
  if (category === "連絡") return "green";
  if (category === "課題") return "amber";
  if (category === "テスト") return "blue";
  return "gray";
}

export default async function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, notice] = await Promise.all([requireUser(), getNotice(id)]);
  if (!notice) notFound();

  const canDelete = user.role === "admin" || notice.author_id === user.id;

  return (
    <div className="space-y-4">
      <Link
        href="/notices"
        prefetch={true}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
      >
        <ArrowLeft className="pointer-events-none size-4" strokeWidth={2.5} />
        お知らせ一覧
      </Link>

      <Panel>
        <div className="space-y-2.5 px-4 py-4">
          <div className="flex items-center gap-2">
            <Pill tone={noticeTone(notice.category)}>{notice.category}</Pill>
            <span className="tabular text-[11px] font-bold text-gray-400">
              {formatJst(notice.created_at, true)}
            </span>
          </div>

          <h1 className="text-xl font-bold leading-snug tracking-tight text-gray-900">
            {notice.title}
          </h1>
          <p className="text-xs font-medium text-gray-500">
            投稿者 {notice.author_name}
          </p>
        </div>

        {notice.body ? (
          <div className="whitespace-pre-wrap border-t border-gray-200 px-4 py-4 text-sm leading-7 text-gray-600">
            {notice.body}
          </div>
        ) : null}

        {canDelete ? (
          <div className="border-t border-gray-200 px-4 py-3">
            <DeleteNotice id={notice.id} />
          </div>
        ) : null}
      </Panel>
    <NoticeReadMarker />
      </div>
  );
}
