import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getRankingEntry, titleFor } from "@/lib/ranking";
import { normaProgress, normaQuota, clampPercent, formatJstShort, formatScheduleDate, formatTime } from "@/lib/norma";
import {
  getNotices,
  getUpcomingSchedules,
  getRecentGrades,
  getNormaBooks,
  getNormaRecords,
} from "@/lib/queries";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  // ユーザーに依存しないクエリは認証と並列に走らせる
  const [user, quota, notices, schedules, books] = await Promise.all([
    requireUser(),
    Promise.resolve(normaQuota()),
    getNotices(3),
    getUpcomingSchedules(3),
    getNormaBooks(),
  ]);

  const isAdmin = user.role === "admin";
  const isGuest = user.role === "guest";
  const [entry, grades, records] = await Promise.all([
    isGuest ? Promise.resolve(null) : getRankingEntry(user.id),
    getRecentGrades(user.id, isAdmin, 3),
    getNormaRecords(user.id),
  ]);

  const total = records.length;
  const pct = normaProgress(total, quota);
  const title = titleFor(user, entry);

  return (
    <div className="space-y-7">
      <div className="space-y-1">
        <p className="text-xs font-medium text-ink-faint">
          {new Intl.DateTimeFormat("ja-JP", {
            timeZone: "Asia/Tokyo",
            year: "numeric",
            month: "long",
            day: "numeric",
            weekday: "short",
          }).format(new Date())}
        </p>
        <h1 className="text-xl font-semibold tracking-tight">
          {user.username}
          <span className="ml-2 align-middle text-xs font-medium text-ink-faint">
            {title}
          </span>
        </h1>
      </div>

      <MonitorLink
        href="/norma"
        label="ノルマ達成率"
        meta={entry ? `${entry.rank}位 / ${books.length}冊` : "ランキング対象外"}
      >
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="tabular text-3xl font-semibold tracking-tight text-ink">
              {total}
            </span>
            <span className="text-xs text-ink-faint">/ {quota} 問</span>
          </div>
          <span
            className={cn(
              "tabular text-sm font-semibold",
              total < quota ? "text-accent" : "text-ink-muted",
            )}
          >
            {pct}%
          </span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-sm bg-line-strong">
          <div
            className={cn(
              "h-full rounded-sm",
              total < quota ? "bg-accent" : "bg-gray-500",
            )}
            style={{ width: `${clampPercent(pct)}%` }}
          />
        </div>
        {entry ? (
          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-ink-faint">
            {entry.title ? (
              <Badge tone={entry.title === "部長" ? "amber" : "neutral"}>
                {entry.title}
              </Badge>
            ) : null}
            <span>累計 {total} 問 · 基準 {quota} 問</span>
          </p>
        ) : (
          <p className="mt-2.5 text-[11px] text-ink-faint">
            閲覧専用アカウントのためランキングには含まれません。
          </p>
        )}
      </MonitorLink>

      <MonitorLink href="/notices" label="お知らせ" meta={`${notices.length}件`}>
        {notices.length === 0 ? (
          <p className="py-1 text-sm text-ink-faint">新しいお知らせはありません。</p>
        ) : (
          <ul className="divide-y divide-line">
            {notices.map((notice) => (
              <li key={notice.id} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                <span className="tabular mt-0.5 w-11 shrink-0 text-[11px] text-ink-faint">
                  {formatJstShort(notice.created_at)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <Badge tone={notice.category === "重要" ? "accent" : "neutral"}>
                      {notice.category}
                    </Badge>
                    <span className="truncate text-sm text-ink">{notice.title}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </MonitorLink>

      <MonitorLink href="/schedule" label="予定" meta="直近3件">
        {schedules.length === 0 ? (
          <p className="py-1 text-sm text-ink-faint">予定は登録されていません。</p>
        ) : (
          <ul className="divide-y divide-line">
            {schedules.map((schedule) => (
              <li key={schedule.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="tabular w-14 shrink-0 text-[11px] font-medium text-ink-muted">
                  {formatScheduleDate(schedule.date)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink">
                  {schedule.title}
                </span>
                <span className="tabular shrink-0 text-[11px] text-ink-faint">
                  {formatTime(schedule.start_time)}
                  {schedule.end_time ? `–${formatTime(schedule.end_time)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </MonitorLink>

      <MonitorLink
        href="/grades"
        label="テスト成績"
        meta={user.role === "admin" ? "全ユーザー" : "自分の成績"}
      >
        {grades.length === 0 ? (
          <p className="py-1 text-sm text-ink-faint">返却されたテストはありません。</p>
        ) : (
          <ul className="divide-y divide-line">
            {grades.map((grade) => (
              <li key={grade.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{grade.test_title}</span>
                  <span className="tabular block text-[11px] text-ink-faint">
                    {formatJstShort(grade.exam_date)}
                  </span>
                </span>
                <span className="tabular shrink-0 text-sm font-semibold text-ink">
                  {grade.score}
                  <span className="text-[11px] font-normal text-ink-faint">
                    /{grade.max_score}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </MonitorLink>

      {isGuest ? (
        <p className="flex items-center gap-2 text-[11px] text-ink-faint">
          <ArrowUpRight className="size-3.5" />
          閲覧専用アカウントです。入力・送信操作は無効化されています。
        </p>
      ) : null}
    </div>
  );
}

function MonitorLink({
  href,
  label,
  meta,
  children,
}: {
  href: string;
  label: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={true}
      className="group block cursor-pointer rounded-lg border border-line bg-surface px-4 py-4 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[13px] font-semibold tracking-tight text-ink">{label}</h2>
        <span className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-ink-faint transition-colors group-hover:bg-white group-hover:text-ink-muted">
          {meta}
          <ChevronRight className="pointer-events-none size-3.5 transition-transform group-hover:translate-x-0.5"
            strokeWidth={2}
          />
        </span>
      </div>
      {children}
    </Link>
  );
}
