"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ListChecks, Target, Trophy } from "lucide-react";
import { setRange, toggleProblem } from "./actions";
import { Button } from "@/components/ui/button";
import { Badge, SectionHeading } from "@/components/ui/primitives";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { DisplayTitle } from "@/lib/auth";
import type { NormaBook, NormaRecord, RankingEntry } from "@/lib/types";

const PAGE_SIZE = 100;

type Props = {
  books: NormaBook[];
  records: NormaRecord[];
  quota: number;
  isGuest: boolean;
  myTotal: number;
  username: string;
  myTitle: DisplayTitle;
  ranking: RankingEntry[];
  nowLabel: string;
};

export function NormaTabs(props: Props) {
  const [tab, setTab] = useState<"record" | "ranking">("record");

  return (
    <div className="space-y-4">
      <PageTitle
        icon={Target}
        title="ノルマ管理"
        subtitle={`累計 ${props.myTotal} 問 · 現在の基準 ${props.quota} 問${
          props.isGuest ? "（閲覧のみ）" : ""
        }`}
      />

      <div
        role="tablist"
        aria-label="ノルマ管理の表示切替"
        className="grid grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-md"
      >
        <TabButton
          active={tab === "record"}
          onClick={() => setTab("record")}
          icon={<ListChecks className="size-4" strokeWidth={1.75} />}
        >
          問題記録
        </TabButton>
        <TabButton
          active={tab === "ranking"}
          onClick={() => setTab("ranking")}
          icon={<Trophy className="size-4" strokeWidth={1.75} />}
          disabled={props.isGuest}
        >
          ランキング
        </TabButton>
      </div>

      {tab === "record" ? <RecordPanel {...props} /> : <RankingPanel {...props} />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35",
        active
          ? "bg-white text-gray-900 shadow-sm ring-1 ring-line-strong"
          : "text-gray-600 hover:bg-white/70 hover:text-gray-900",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function RecordPanel({ books, records, isGuest }: Props) {
  const [bookId, setBookId] = useState(books[0]?.id ?? "");
  const [pending, startTransition] = useTransition();
  const [rangeFrom, setRangeFrom] = useState("1");
  const [rangeTo, setRangeTo] = useState("50");
  const [message, setMessage] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  const book = books.find((item) => item.id === bookId) ?? books[0];

  const completed = useMemo(() => {
    const set = new Set<number>();
    for (const record of records) {
      if (record.book_id === bookId) set.add(record.problem_number);
    }
    return set;
  }, [records, bookId]);

  if (!book) {
    return <p className="text-sm text-gray-500">参考書データが未登録です。</p>;
  }

  const done = completed.size;
  const pct = Math.round((done / book.total_problems) * 100);

  const pageCount = Math.ceil(book.total_problems / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * PAGE_SIZE + 1;
  const end = Math.min(book.total_problems, start + PAGE_SIZE - 1);

  const jumpToRange = (nextPage: number) => {
    setPage(nextPage);
    setRangeFrom(String(nextPage * PAGE_SIZE + 1));
    setRangeTo(String(Math.min(book.total_problems, (nextPage + 1) * PAGE_SIZE)));
  };

  const run = (fn: () => Promise<void>) => {
    setMessage(null);
    startTransition(async () => {
      try {
        await fn();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "更新に失敗しました");
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <Select
          value={book.id}
          onChange={(event) => {
            setBookId(event.target.value);
            setPage(0);
          }}
          aria-label="参考書を選択"
        >
          {books.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}（全{item.total_problems}題）
            </option>
          ))}
        </Select>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3">
          <div>
            <p className="text-sm font-bold text-gray-900">
              <span className="tabular text-lg">{done}</span>
              <span className="text-xs font-bold text-gray-500">
                {" "}
                / {book.total_problems} 題
              </span>
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-gray-500">{book.title}</p>
          </div>
          <span className="tabular text-sm font-bold text-blue-700">{pct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {!isGuest ? (
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
          <p className="text-xs font-bold text-gray-700">範囲で一括チェック</p>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={book.total_problems}
                value={rangeFrom}
                onChange={(event) => setRangeFrom(event.target.value)}
                aria-label="開始番号"
                className="h-10 text-center tabular"
              />
            </div>
            <span className="pb-2.5 text-xs text-gray-500">〜</span>
            <div className="flex-1">
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={book.total_problems}
                value={rangeTo}
                onChange={(event) => setRangeTo(event.target.value)}
                aria-label="終了番号"
                className="h-10 text-center tabular"
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              className="shrink-0"
              disabled={pending}
              onClick={() =>
                run(() =>
                  setRange(
                    book.id,
                    Number(rangeFrom),
                    Number(rangeTo),
                    true,
                    book.total_problems,
                  ),
                )
              }
            >
              完了
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0 px-3"
              disabled={pending}
              aria-label="範囲のチェックを外す"
              onClick={() =>
                run(() =>
                  setRange(
                    book.id,
                    Number(rangeFrom),
                    Number(rangeTo),
                    false,
                    book.total_problems,
                  ),
                )
              }
            >
              解除
            </Button>
          </div>
          {message ? (
            <p className="text-xs font-bold text-red-600" role="alert">
              {message}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
          閲覧専用アカウントのため、チェックの変更はできません。
        </p>
      )}

      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
        <div className="flex items-end justify-between gap-3">
          <SectionHeading title="問題一覧" description="タップで完了 / 解除" />
          {pageCount > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="前の100問"
                disabled={currentPage === 0}
                onClick={() => jumpToRange(currentPage - 1)}
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 shadow-sm transition-colors hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="pointer-events-none size-4" strokeWidth={2} />
              </button>
              <span className="tabular w-14 text-center text-[11px] font-bold text-gray-500">
                {start}–{end}
              </span>
              <button
                type="button"
                aria-label="次の100問"
                disabled={currentPage >= pageCount - 1}
                onClick={() => jumpToRange(currentPage + 1)}
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 shadow-sm transition-colors hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight className="pointer-events-none size-4" strokeWidth={2} />
              </button>
            </div>
          ) : null}
        </div>
        <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
          {Array.from({ length: end - start + 1 }, (_, index) => {
            const number = start + index;
            const isDone = completed.has(number);
            return (
              <button
                key={number}
                type="button"
                disabled={isGuest || pending}
                aria-pressed={isDone}
                aria-label={`第${number}問 ${isDone ? "完了" : "未完了"}`}
                onClick={() => run(() => toggleProblem(book.id, number))}
                className={cn(
                  "tabular relative flex h-9 cursor-pointer items-center justify-center rounded-md border text-[11px] font-bold transition-colors",
                  isDone
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700",
                  (isGuest || pending) && "cursor-not-allowed opacity-60",
                )}
              >
                {number}
                {isDone ? (
                  <Check
                    className="absolute right-0.5 top-0.5 size-2 text-white"
                    strokeWidth={3}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RankingPanel({ ranking, quota, username }: Props) {
  if (ranking.length === 0) {
    return (
      <p className="rounded-xl border border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500 shadow-md">
        ランキング対象のユーザーがいません。
      </p>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-md">
      <SectionHeading
        title="累計完了問題数"
        description={`基準 ${quota} 問 · 蓄積式（週間リセットなし）`}
      />

      <ol className="divide-y divide-gray-200">
        {ranking.map((entry) => {
          const isMe = entry.username === username;
          return (
            <li
              key={entry.userId}
              className={cn(
                "flex items-center gap-3 py-2.5",
                isMe && "-mx-2 rounded-lg bg-blue-50 px-2 ring-1 ring-blue-200",
              )}
            >
              <span
                className={cn(
                  "tabular w-6 shrink-0 text-center text-sm font-bold",
                  entry.rank === 1
                    ? "text-amber-700"
                    : entry.rank === 2
                      ? "text-gray-600"
                      : "text-gray-500",
                )}
              >
                {entry.rank}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "truncate text-sm",
                      entry.belowQuota
                        ? "font-bold text-red-600"
                        : "font-bold text-gray-900",
                    )}
                  >
                    {entry.username}
                  </span>
                  {isMe ? <Badge tone="muted">自分</Badge> : null}
                  {entry.title ? (
                    <Badge tone={entry.title === "部長" ? "amber" : "neutral"}>
                      {entry.title}
                    </Badge>
                  ) : null}
                </span>
              </span>

              <span className="tabular shrink-0 text-sm font-bold text-gray-900">
                {entry.total}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-gray-500">
        <ChevronDown className="mt-0.5 size-3.5 shrink-0" />
        赤い太字のユーザーは基準ノルマ（{quota}問）に未達です。1位には「部長」、2位には「副部長」の役職が自動付与されます。
      </p>
    </div>
  );
}
