import type { Metadata } from "next";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { PushNotificationCard } from "@/components/push-notification-card";
import { requireUser } from "@/lib/auth";
import { getRankingEntry, titleFor, TITLE_STYLE } from "@/lib/ranking";
import { getNormaBooks, getNormaRecords } from "@/lib/queries";
import { normaQuota, formatJst } from "@/lib/norma";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "アカウント詳細" };

export default async function AccountPage() {
  const [user, books] = await Promise.all([requireUser(), getNormaBooks()]);
  const [entry, records] = await Promise.all([
    getRankingEntry(user.id),
    getNormaRecords(user.id),
  ]);

  const title = titleFor(user, entry);
  const quota = normaQuota();
  const byBook = new Map<string, number>();
  for (const record of records) {
    byBook.set(record.book_id, (byBook.get(record.book_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-4">
      <PageTitle
        icon={UserRound}
        title="アカウント詳細"
        subtitle="ログイン中のアカウント情報と通知設定です。"
      />

      <PushNotificationCard />

      <Panel>
        <div className="flex items-center gap-3.5 border-b border-gray-200 px-4 py-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-sm">
            {user.username.slice(0, 2)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-gray-900">
              {user.username}
            </p>
            <span
              className={cn(
                "mt-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold",
                TITLE_STYLE[title],
              )}
            >
              <ShieldCheck className="size-3" strokeWidth={2.4} />
              {title}
            </span>
          </div>
        </div>

        <dl className="divide-y divide-gray-200 px-4">
          <Row label="ユーザー名" value={user.username} />
          <Row label="パスワード" value={user.password} mono />
          <Row label="役職" value={title} />
          <Row
            label="ランキング"
            value={
              entry ? `${entry.rank} 位 / ${entry.total} 問` : "対象外（閲覧専用）"
            }
          />
          <Row label="ノルマ基準" value={`${quota} 問`} />
          <Row label="登録日" value={formatJst(user.created_at)} />
        </dl>
      </Panel>

      <Panel>
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-2.5">
          <h2 className="text-sm font-bold text-gray-900">参考書別の完了数</h2>
          <span className="ml-auto text-[11px] font-bold text-gray-400">
            {books.length}冊
          </span>
        </div>
        <ul className="divide-y divide-gray-200 px-4">
          {books.map((book) => {
            const done = byBook.get(book.id) ?? 0;
            const pct = Math.round((done / book.total_problems) * 100);
            return (
              <li key={book.id} className="py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-bold text-gray-900">
                    {book.title}
                  </span>
                  <span className="tabular shrink-0 text-[11px] font-bold text-gray-500">
                    {done}/{book.total_problems}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="block h-2 w-full overflow-hidden rounded-full bg-gray-200">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="tabular w-8 shrink-0 text-right text-[10px] font-bold text-gray-400">
                    {pct}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      {entry?.belowQuota ? (
        <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600">
          <Pill tone="red">未達</Pill>
          現在の累計 {entry.total} 問はノルマ基準 {quota} 問に達していません。
        </p>
      ) : null}

      <form action="/api/logout" method="post">
        <button
          type="submit"
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 text-sm font-bold text-gray-600 shadow-sm transition-colors hover:border-red-400 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="pointer-events-none size-4" strokeWidth={2.2} />
          ログアウト
        </button>
      </form>

      <p className="text-center text-[11px] font-medium text-blue-100">
        部長・副部長はランキング順位に応じて自動的に付与されます。
      </p>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-xs font-medium text-gray-500">{label}</dt>
      <dd
        className={cn(
          "text-sm font-bold text-gray-900",
          mono && "tabular font-mono text-xs",
        )}
      >
        {value}
      </dd>
    </div>
  );
}