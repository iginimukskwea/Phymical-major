import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  Target,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getRankingEntry, titleFor } from "@/lib/ranking";
import {
  clampPercent,
  formatJstShort,
  formatScheduleDate,
  formatTime,
  normaProgress,
  normaQuota,
} from "@/lib/norma";
import {
  getNormaBooks,
  getNotices,
  getNormaRecords,
  getReadNoticeIds,
  getRecentGrades,
  getUpcomingSchedules,
} from "@/lib/queries";
import { Panel, PanelHeader, Pill } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

function subjectTags(title: string): { label: string; className: string }[] {
  const t = title;
  const tags: { label: string; className: string }[] = [];
  if (/物理|力学|電磁|波動|光|熱/.test(t)) {
    tags.push({ label: "物", className: "bg-blue-600 text-white" });
  }
  if (/化学|mol|有機|無機|反応/.test(t)) {
    tags.push({ label: "化", className: "bg-emerald-600 text-white" });
  }
  if (/生物|遺伝|細胞|生態/.test(t)) {
    tags.push({ label: "生", className: "bg-lime-600 text-white" });
  }
  if (/数学|数理|計算|確率/.test(t)) {
    tags.push({ label: "数", className: "bg-violet-600 text-white" });
  }
  if (/mtg|ミーティング|会議|面談|打合/i.test(t)) {
    tags.push({ label: "Mtg", className: "bg-gray-600 text-white" });
  }
  if (/テスト|模試|試験|演習/.test(t)) {
    tags.push({ label: "演習", className: "bg-amber-500 text-white" });
  }
  return tags.slice(0, 3);
}

function noticeTone(category: string): "red" | "green" | "blue" | "amber" | "gray" {
  if (category === "重要") return "red";
  if (category === "連絡") return "green";
  if (category === "課題") return "amber";
  if (category === "テスト") return "blue";
  return "gray";
}

export default async function HomePage() {
  const [user, quota, notices, schedules, books] = await Promise.all([
    requireUser(),
    Promise.resolve(normaQuota()),
    getNotices(3),
    getUpcomingSchedules(3),
    getNormaBooks(),
  ]);

  const isAdmin = user.role === "admin";
  const isGuest = user.role === "guest";
  const [entry, grades, records, readNoticeIds] = await Promise.all([
    isGuest ? Promise.resolve(null) : getRankingEntry(user.id),
    getRecentGrades(user.id, isAdmin, 3),
    getNormaRecords(user.id),
    getReadNoticeIds(user.id),
  ]);

  const total = records.length;
  const pct = normaProgress(total, quota);
  const clamped = clampPercent(pct);
  const title = titleFor(user, entry);
  const achieved = pct >= 100;
  const today = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(new Date());

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-blue-100">{today}</p>
          <p className="mt-0.5 truncate text-base font-bold tracking-tight text-white">
            {user.username}
            <span className="ml-2 align-middle text-[11px] font-bold text-blue-100">
              {title}
            </span>
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white ring-1 ring-white/25">
          選抜クラス
        </span>
      </div>

      {isGuest ? (
        <p className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-[11px] font-medium text-blue-100">
          <ArrowUpRight className="size-3.5 shrink-0" />
          閲覧専用アカウントです。入力・送信操作は無効化されています。
        </p>
      ) : null}

      {/* 1. ノルマ達成率 */}
      <Panel>
        <Link href="/norma" prefetch={true} className="block">
          <PanelHeader
            icon={Target}
            title="ノルマ達成率"
            count={entry ? `${entry.rank}位` : undefined}
          />
          <div className="px-4 py-4">
            <div className="flex items-end justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="tabular text-4xl font-bold leading-none tracking-tight text-gray-900">
                  {total}
                </span>
                <span className="text-sm font-bold text-gray-400">/ {quota} 問</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={cn(
                    "tabular text-2xl font-bold leading-none tracking-tight",
                    achieved ? "text-green-600" : "text-red-600",
                  )}
                >
                  {pct}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  達成率
                </span>
              </div>
            </div>

            <div className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className={cn(
                  "h-full rounded-full shadow-sm transition-[width] duration-500 ease-out",
                  achieved
                    ? "bg-gradient-to-r from-green-500 to-emerald-500"
                    : "bg-gradient-to-r from-blue-600 to-blue-500",
                )}
                style={{ width: `${clamped}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {entry?.title ? (
                <Pill tone={entry.title === "部長" ? "amber" : "gray"}>
                  {entry.title}
                </Pill>
              ) : null}
              <span className="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600">
                累計 {total} 問
              </span>
              <span className="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600">
                基準 {quota} 問
              </span>
              <span className="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-600">
                全 {books.length} 冊
              </span>
              {entry && total < quota ? (
                <Pill tone="red">未達</Pill>
              ) : null}
            </div>
          </div>
        </Link>
      </Panel>

      {/* 2. お知らせ */}
      <Panel>
        <Link href="/notices" prefetch={true} className="block">
          <PanelHeader icon={Bell} title="お知らせ" count={`${notices.length}件`} />
        </Link>
        {notices.length === 0 ? (
          <p className="px-4 py-5 text-sm text-gray-400">
            新しいお知らせはありません。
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
                    className="flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-blue-50"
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
                          {formatJstShort(notice.created_at)}
                        </span>
                        <Pill tone={noticeTone(notice.category)}>{notice.category}</Pill>
                        {isUnread ? <Pill tone="red">NEW</Pill> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-gray-900">
                        {notice.title}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {/* 3. 予定 (枠ボックス) */}
      <Panel>
        <Link href="/schedule" prefetch={true} className="block">
          <PanelHeader
            icon={CalendarDays}
            title="予定"
            count={`${schedules.length}件`}
          />
          {schedules.length === 0 ? (
            <p className="px-4 py-5 text-sm text-gray-400">
              予定は登録されていません。
            </p>
          ) : (
            <div className="space-y-2 p-3">
              {schedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="rounded-lg border-l-4 border-l-blue-600 border-y border-r border-gray-200 bg-blue-50 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular text-[11px] font-bold text-blue-700">
                      {formatScheduleDate(schedule.date)}
                    </span>
                    <span className="tabular text-[11px] font-bold text-blue-700">
                      {formatTime(schedule.start_time) || "–"}
                      {schedule.end_time ? `–${formatTime(schedule.end_time)}` : ""}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-gray-900">
                    {schedule.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {subjectTags(schedule.title).map((tag) => (
                      <span
                        key={tag.label}
                        className={cn(
                          "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold leading-none",
                          tag.className,
                        )}
                      >
                        {tag.label}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Link>
      </Panel>

      {/* 4. テスト成績 (テーブル) */}
      <Panel>
        <Link href="/grades" prefetch={true} className="block">
          <PanelHeader
            icon={ChartNoAxesColumn}
            title="テスト成績"
            count={isAdmin ? "全員" : "自分"}
          />
          {grades.length === 0 ? (
            <p className="px-4 py-5 text-sm text-gray-400">
              返却されたテストはありません。
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border-b border-gray-200 px-3 py-2 text-[11px] font-bold text-gray-500">
                      テスト名
                    </th>
                    <th className="w-16 border-b border-gray-200 px-2 py-2 text-[11px] font-bold text-gray-500">
                      実施日
                    </th>
                    <th className="w-28 border-b border-gray-200 px-3 py-2 text-right text-[11px] font-bold text-gray-500">
                      得点
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {grades.map((grade) => {
                    const rate = Math.round((grade.score / grade.max_score) * 100);
                    return (
                      <tr key={grade.id} className="border-b border-gray-200 last:border-0">
                        <td className="px-3 py-2.5">
                          <p className="line-clamp-2 text-sm font-bold leading-snug text-gray-900">
                            {grade.test_title}
                          </p>
                        </td>
                        <td className="tabular whitespace-nowrap px-2 py-2.5 text-[11px] font-medium text-gray-500">
                          {formatJstShort(grade.exam_date)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <span className="tabular text-sm font-bold text-gray-900">
                            {grade.score}
                            <span className="text-[11px] font-bold text-gray-400">
                              /{grade.max_score}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "tabular ml-1.5 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold leading-none",
                              rate >= 80
                                ? "bg-green-100 text-green-700"
                                : rate >= 60
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-red-50 text-red-600",
                            )}
                          >
                            {rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Link>
      </Panel>

      <p className="pb-2 text-center text-[10px] font-medium text-blue-200">
        Phymical-major · 学習管理ポータル
      </p>
    </div>
  );
}