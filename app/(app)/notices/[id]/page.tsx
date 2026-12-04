import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getNotice } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Badge } from "@/components/ui/primitives";
import { DeleteNotice } from "./delete-notice";

export const metadata: Metadata = { title: "お知らせ" };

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
    <article className="space-y-6">
      <div>
        <Link
          href="/notices"
          className="-ml-1 mb-3 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          お知らせ一覧
        </Link>

        <div className="flex items-center gap-2">
          <Badge tone={notice.category === "重要" ? "accent" : "neutral"}>
            {notice.category}
          </Badge>
          <span className="tabular text-[11px] text-ink-faint">
            {formatJst(notice.created_at, true)}
          </span>
        </div>

        <h1 className="mt-2.5 text-xl font-semibold leading-snug tracking-tight">
          {notice.title}
        </h1>
        <p className="mt-1.5 text-xs text-ink-faint">投稿者 {notice.author_name}</p>
      </div>

      {notice.body ? (
        <div className="whitespace-pre-wrap border-t border-line pt-5 text-sm leading-7 text-ink-muted">
          {notice.body}
        </div>
      ) : null}

      {canDelete ? (
        <div className="border-t border-line pt-4">
          <DeleteNotice id={notice.id} />
        </div>
      ) : null}
    </article>
  );
}
