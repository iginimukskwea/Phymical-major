import type { Metadata } from "next";
import { LogOut, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getRankingEntry, titleFor, TITLE_STYLE } from "@/lib/ranking";
import { getNormaBooks, getNormaRecords } from "@/lib/queries";
import { normaQuota, formatJst } from "@/lib/norma";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "アカウント詳細" };

export default async function AccountPage() {
  const user = await requireUser();
  const [entry, books, records] = await Promise.all([
    getRankingEntry(user.id),
    getNormaBooks(),
    getNormaRecords(user.id),
  ]);

  const title = titleFor(user, entry);
  const quota = normaQuota();
  const byBook = new Map<string, number>();
  for (const record of records) {
    byBook.set(record.book_id, (byBook.get(record.book_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">アカウント詳細</h1>
        <p className="mt-0.5 text-xs text-ink-faint">ログイン中のアカウント情報です。</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface-2 text-lg font-semibold text-ink">
          {user.username.slice(0, 2)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold tracking-tight">
            {user.username}
          </p>
          <span
            className={cn(
              "mt-1 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
              TITLE_STYLE[title],
            )}
          >
            <ShieldCheck className="size-3" strokeWidth={2} />
            {title}
          </span>
        </div>
      </div>

      <dl className="divide-y divide-line border-y border-line">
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

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">参考書別の完了数</h2>
        <ul className="divide-y divide-line border-y border-line">
          {books.map((book) => {
            const done = byBook.get(book.id) ?? 0;
            const pct = Math.round((done / book.total_problems) * 100);
            return (
              <li key={book.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{book.title}</span>
                  <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-sm bg-line-strong">
                    <span
                      className="block h-full rounded-sm bg-gray-500"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                </span>
                <span className="tabular shrink-0 text-[11px] text-ink-faint">
                  {done}/{book.total_problems}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {entry?.belowQuota ? (
        <p className="rounded-md border border-accent/30 bg-accent/5 px-3 py-2.5 text-xs text-accent">
          現在の累計 {entry.total} 問はノルマ基準 {quota} 問に未達です。
        </p>
      ) : null}

      <form action="/api/logout" method="post" className="pt-1">
        <button
          type="submit"
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-line-strong bg-surface-2 px-5 text-sm font-medium text-ink-muted transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-accent active:scale-[0.98]"
        >
          <LogOut className="pointer-events-none size-4" strokeWidth={1.75} />
          ログアウト
        </button>
      </form>

      <p className="text-[11px] leading-relaxed text-ink-faint">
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
      <dt className="text-xs text-ink-faint">{label}</dt>
      <dd className={cn("text-sm font-medium text-ink", mono && "tabular font-mono text-xs")}>
        {value}
      </dd>
    </div>
  );
}
