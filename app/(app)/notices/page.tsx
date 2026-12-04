import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canPostNotice, getRankingEntry } from "@/lib/ranking";
import { getNotices } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "お知らせ" };

export default async function NoticesPage() {
  const user = await requireUser();
  const [notices, entry] = await Promise.all([
    getNotices(),
    getRankingEntry(user.id),
  ]);
  const canPost = canPostNotice(user, entry);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">お知らせ</h1>
          <p className="mt-0.5 text-xs text-ink-faint">
            全ユーザーが閲覧できます。投稿は Mr.F と部長のみ。
          </p>
        </div>
        {canPost ? (
          <Link href="/notices/new" className={buttonClass("primary", "sm")}>
            <Plus className="pointer-events-none size-4" strokeWidth={2} />
            投稿
          </Link>
        ) : null}
      </div>

      {notices.length === 0 ? (
        <EmptyState
          title="お知らせはまだありません"
          description={
            canPost
              ? "「投稿」から最初のお知らせを作成できます。"
              : "新しいお知らせが届くとここに表示されます。"
          }
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {notices.map((notice) => (
            <li key={notice.id}>
              <Link
                href={`/notices/${notice.id}`}
                className="flex flex-col gap-2 px-1 py-4 transition-colors hover:bg-surface active:scale-[0.998]"
              >
                <div className="flex items-center gap-2">
                  <Badge tone={notice.category === "重要" ? "accent" : "neutral"}>
                    {notice.category}
                  </Badge>
                  <span className="tabular text-[11px] text-ink-faint">
                    {formatJst(notice.created_at)}
                  </span>
                  <span className="ml-auto truncate text-[11px] text-ink-faint">
                    {notice.author_name}
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug text-ink">
                  {notice.title}
                </p>
                {notice.body ? (
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-faint">
                    {notice.body}
                  </p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
