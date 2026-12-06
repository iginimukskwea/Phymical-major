import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canPostNotice, getRankingEntry } from "@/lib/ranking";
import { getNotices, getReadNoticeIds } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { buttonClass } from "@/components/ui/button";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "お知らせ" };

function noticeTone(category: string): "red" | "green" | "blue" | "amber" | "gray" {
  if (category === "重要") return "red";
  if (category === "連絡") return "green";
  if (category === "課題") return "amber";
  if (category === "テスト") return "blue";
  return "gray";
}

export default async function NoticesPage() {
  const user = await requireUser();
  const [notices, entry, readNoticeIds] = await Promise.all([
    getNotices(),
    getRankingEntry(user.id),
    getReadNoticeIds(user.id),
  ]);
  const canPost = canPostNotice(user, entry);

  return (
    <div className="space-y-4">
      <PageTitle
        icon={Bell}
        title="お知らせ"
        subtitle="全ユーザーが閲覧できます。投稿は Mr.F と部長のみ。"
        action={
          canPost ? (
            <Link
              href="/notices/new"
              prefetch={true}
              className={buttonClass("primary", "sm")}
            >
              <Plus className="pointer-events-none size-4" strokeWidth={2.5} />
              投稿
            </Link>
          ) : null
        }
      />

      <Panel>
        {notices.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            お知らせはまだありません。
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {notices.map((notice) => {
              const isUnread = !readNoticeIds.has(notice.id);
              return (
                <li key={notice.id}>
                  <Link
                    href={`/notices/${notice.id}`}
                    prefetch={true}
                    className="flex items-start gap-2.5 px-4 py-3.5 transition-colors hover:bg-blue-50"
                  >
                    <span
                      className={cn(
                        "pointer-events-none mt-[7px] size-2 shrink-0 rounded-full",
                        isUnread ? "bg-blue-600" : "bg-gray-300",
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="tabular text-[11px] font-bold text-gray-400">
                          {formatJst(notice.created_at)}
                        </span>
                        <Pill tone={noticeTone(notice.category)}>{notice.category}</Pill>
                        {isUnread ? <Pill tone="red">NEW</Pill> : null}
                        <span className="ml-auto truncate text-[11px] font-medium text-gray-400">
                          {notice.author_name}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold leading-snug text-gray-900">
                        {notice.title}
                      </p>
                      {notice.body ? (
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-gray-500">
                          {notice.body}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}