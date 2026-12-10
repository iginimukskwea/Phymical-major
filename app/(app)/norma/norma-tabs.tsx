"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import {
  setRange,
  syncProblemBatch,
  type ProblemChange,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Badge, SectionHeading } from "@/components/ui/primitives";
import { PageTitle } from "@/components/ui/panel";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { DisplayTitle } from "@/lib/auth";
import type { NormaBook, NormaRecord, RankingEntry } from "@/lib/types";

const PAGE_SIZE = 100;
const SYNC_DEBOUNCE_MS = 400;
const LAST_BOOK_STORAGE_KEY = "phymical_last_norma_book_id";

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

type CompletedMap = Record<string, Set<number>>;

type UndoBatch = {
  bookId: string;
  label: string;
  previousSet: Set<number>;
  changes: ProblemChange[];
};

function buildCompletedMap(records: NormaRecord[]): CompletedMap {
  const map: CompletedMap = {};
  for (const record of records) {
    if (!map[record.book_id]) {
      map[record.book_id] = new Set();
    }
    map[record.book_id].add(record.problem_number);
  }
  return map;
}

function findFirstUncompleted(
  completed: Set<number>,
  totalProblems: number,
): number | null {
  for (let n = 1; n <= totalProblems; n++) {
    if (!completed.has(n)) return n;
  }
  return null;
}

export function NormaTabs(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState("record" as "record" | "ranking");
  const [completedMap, setCompletedMap] = useState(() =>
    buildCompletedMap(props.records),
  );
  const [syncingCount, setSyncingCount] = useState(0);
  const [message, setMessage] = useState(null as string | null);
  const [undoBatch, setUndoBatch] = useState(null as UndoBatch | null);

  const initialPendingOps: Map<string, ProblemChange> = new Map();
  const pendingOpsRef = useRef(initialPendingOps);
  const timerRef = useRef(null as number | null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (pendingOpsRef.current.size === 0 && syncingCount === 0) {
      setCompletedMap(buildCompletedMap(props.records));
    }
  }, [props.records, syncingCount]);

  const liveTotal = useMemo(() => {
    let sum = 0;
    for (const set of Object.values(completedMap)) {
      sum += set.size;
    }
    return sum;
  }, [completedMap]);

  const flushPending = useCallback(async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingOpsRef.current.size === 0) return;

    const batch = Array.from(pendingOpsRef.current.values());
    pendingOpsRef.current.clear();
    dirtyRef.current = true;

    setSyncingCount((c) => c + 1);
    const res = await syncProblemBatch(batch);
    setSyncingCount((c) => Math.max(0, c - 1));

    if (res.error) {
      setMessage(res.error);
      setCompletedMap((prev) => {
        const next: CompletedMap = {};
        for (const [k, v] of Object.entries(prev)) {
          next[k] = new Set(v);
        }
        for (const op of batch) {
          const set: Set<number> = next[op.bookId] ?? new Set();
          if (op.completed) {
            set.delete(op.problemNumber);
          } else {
            set.add(op.problemNumber);
          }
          next[op.bookId] = set;
        }
        return next;
      });
    }
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        void flushPending();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      void flushPending();
    };
  }, [flushPending]);

  const scheduleFlush = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void flushPending();
    }, SYNC_DEBOUNCE_MS);
  }, [flushPending]);

  const handleSetProblemState = useCallback(
    (bookId: string, problemNumber: number, completed: boolean) => {
      if (props.isGuest) return;
      setMessage(null);

      setCompletedMap((prev) => {
        const currentSet: Set<number> = prev[bookId] ?? new Set();
        if (currentSet.has(problemNumber) === completed) return prev;
        const nextSet = new Set(currentSet);
        if (completed) {
          nextSet.add(problemNumber);
        } else {
          nextSet.delete(problemNumber);
        }

        pendingOpsRef.current.set(`${bookId}:${problemNumber}`, {
          bookId,
          problemNumber,
          completed,
        });

        return { ...prev, [bookId]: nextSet };
      });

      scheduleFlush();
    },
    [props.isGuest, scheduleFlush],
  );

  const handleToggleProblem = useCallback(
    (bookId: string, problemNumber: number) => {
      if (props.isGuest) return;
      setMessage(null);

      setCompletedMap((prev) => {
        const currentSet: Set<number> = prev[bookId] ?? new Set();
        const nextSet = new Set(currentSet);
        const nextCompleted = !nextSet.has(problemNumber);
        if (nextCompleted) {
          nextSet.add(problemNumber);
        } else {
          nextSet.delete(problemNumber);
        }

        pendingOpsRef.current.set(`${bookId}:${problemNumber}`, {
          bookId,
          problemNumber,
          completed: nextCompleted,
        });

        return { ...prev, [bookId]: nextSet };
      });

      scheduleFlush();
    },
    [props.isGuest, scheduleFlush],
  );

  const handleSetRange = useCallback(
    async (
      bookId: string,
      from: number,
      to: number,
      completed: boolean,
      totalProblems: number,
    ) => {
      if (props.isGuest) return;
      setMessage(null);

      const start = Math.max(1, Math.min(from, to));
      const end = Math.min(totalProblems, Math.max(from, to));
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
        setMessage("範囲の指定が正しくありません。");
        return;
      }

      for (const key of Array.from(pendingOpsRef.current.keys())) {
        if (key.startsWith(`${bookId}:`)) {
          pendingOpsRef.current.delete(key);
        }
      }

      let snapshotBefore: Set<number> | null = null;
      const undoChanges: ProblemChange[] = [];

      setCompletedMap((prev) => {
        const currentSet: Set<number> = prev[bookId] ?? new Set();
        snapshotBefore = new Set(currentSet);
        const nextSet = new Set(currentSet);
        for (let n = start; n <= end; n++) {
          const wasCompleted = currentSet.has(n);
          if (wasCompleted !== completed) {
            undoChanges.push({
              bookId,
              problemNumber: n,
              completed: wasCompleted,
            });
          }
          if (completed) {
            nextSet.add(n);
          } else {
            nextSet.delete(n);
          }
        }
        return { ...prev, [bookId]: nextSet };
      });

      if (snapshotBefore && undoChanges.length > 0) {
        const rangeLabel = start === end ? `${start}番` : `${start}〜${end}番`;
        setUndoBatch({
          bookId,
          label: `${rangeLabel}を${completed ? "完了" : "解除"}しました`,
          previousSet: snapshotBefore,
          changes: undoChanges,
        });
      }

      dirtyRef.current = true;
      setSyncingCount((c) => c + 1);
      const res = await setRange(bookId, start, end, completed, totalProblems);
      setSyncingCount((c) => Math.max(0, c - 1));

      if (res.error) {
        setMessage(res.error);
        setUndoBatch(null);
        if (snapshotBefore) {
          const restore = snapshotBefore;
          setCompletedMap((prev) => ({ ...prev, [bookId]: restore }));
        }
      }
    },
    [props.isGuest],
  );

  const handleUndo = useCallback(() => {
    if (!undoBatch || props.isGuest) return;
    const target = undoBatch;
    setUndoBatch(null);
    setMessage(null);

    setCompletedMap((prev) => ({
      ...prev,
      [target.bookId]: new Set(target.previousSet),
    }));

    for (const change of target.changes) {
      pendingOpsRef.current.set(`${change.bookId}:${change.problemNumber}`, change);
    }
    void flushPending();
  }, [undoBatch, props.isGuest, flushPending]);

  const handleTabChange = (nextTab: "record" | "ranking") => {
    setTab(nextTab);
    if (nextTab === "ranking" && dirtyRef.current) {
      dirtyRef.current = false;
      void flushPending().then(() => router.refresh());
    }
  };

  const remainingToQuota = props.quota - liveTotal;

  return (
    <div className="space-y-4">
      <PageTitle
        icon={Target}
        title="ノルマ管理"
        subtitle={
          remainingToQuota > 0
            ? `累計 ${liveTotal} 問 · 基準 ${props.quota} 問（あと ${remainingToQuota} 問）`
            : `累計 ${liveTotal} 問 · 基準達成（+${Math.abs(remainingToQuota)} 問リード）`
        }
      />

      <div
        role="tablist"
        aria-label="ノルマ管理の表示切替"
        className="grid grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-md"
      >
        <TabButton
          active={tab === "record"}
          onClick={() => handleTabChange("record")}
          icon={<ListChecks className="size-4" strokeWidth={1.75} />}
        >
          問題記録
        </TabButton>
        <TabButton
          active={tab === "ranking"}
          onClick={() => handleTabChange("ranking")}
          icon={<Trophy className="size-4" strokeWidth={1.75} />}
          disabled={props.isGuest}
        >
          ランキング
        </TabButton>
      </div>

      {tab === "record" ? (
        <RecordPanel
          books={props.books}
          completedMap={completedMap}
          quota={props.quota}
          liveTotal={liveTotal}
          isGuest={props.isGuest}
          syncing={syncingCount > 0}
          message={message}
          undoBatch={undoBatch}
          onDismissUndo={() => setUndoBatch(null)}
          onUndo={handleUndo}
          onToggleProblem={handleToggleProblem}
          onSetProblemState={handleSetProblemState}
          onSetRange={handleSetRange}
        />
      ) : (
        <RankingPanel {...props} liveTotal={liveTotal} />
      )}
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

function RecordPanel({
  books,
  completedMap,
  quota,
  liveTotal,
  isGuest,
  syncing,
  message,
  undoBatch,
  onDismissUndo,
  onUndo,
  onToggleProblem,
  onSetProblemState,
  onSetRange,
}: {
  books: NormaBook[];
  completedMap: CompletedMap;
  quota: number;
  liveTotal: number;
  isGuest: boolean;
  syncing: boolean;
  message: string | null;
  undoBatch: UndoBatch | null;
  onDismissUndo: () => void;
  onUndo: () => void;
  onToggleProblem: (bookId: string, problemNumber: number) => void;
  onSetProblemState: (bookId: string, problemNumber: number, completed: boolean) => void;
  onSetRange: (
    bookId: string,
    from: number,
    to: number,
    completed: boolean,
    totalProblems: number,
  ) => Promise<void>;
}) {
  const [bookId, setBookId] = useState(() => books[0]?.id ?? "");
  const [rangeFrom, setRangeFrom] = useState("1");
  const [rangeTo, setRangeTo] = useState("5");
  const [page, setPage] = useState(0);
  const [twoTapMode, setTwoTapMode] = useState(false);
  const [twoTapStart, setTwoTapStart] = useState(null as number | null);
  const [showManualRange, setShowManualRange] = useState(false);

  const initializedBookRef = useRef(false);
  const dragRef = useRef({
    active: false,
    targetState: true,
    visited: new Set() as Set<number>,
  });

  // 初回マウント時に前回使っていた参考書を復元し、未完了問題の先頭ページへ移動
  useEffect(() => {
    if (initializedBookRef.current || books.length === 0) return;
    initializedBookRef.current = true;

    let targetBook = books[0];
    try {
      const savedId = window.localStorage.getItem(LAST_BOOK_STORAGE_KEY);
      if (savedId) {
        const found = books.find((b) => b.id === savedId);
        if (found) targetBook = found;
      }
    } catch {
      // localStorage が使えない環境は無視
    }

    setBookId(targetBook.id);
    const set: Set<number> = completedMap[targetBook.id] ?? new Set();
    const firstNext = findFirstUncompleted(set, targetBook.total_problems) ?? 1;
    const targetPage = Math.floor((firstNext - 1) / PAGE_SIZE);
    setPage(targetPage);
    setRangeFrom(String(firstNext));
    setRangeTo(String(Math.min(targetBook.total_problems, firstNext + 4)));
  }, [books, completedMap]);

  useEffect(() => {
    const stopDrag = () => {
      dragRef.current.active = false;
      dragRef.current.visited.clear();
    };
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    return () => {
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };
  }, []);

  const book = books.find((item) => item.id === bookId) ?? books[0];
  const completed: Set<number> = completedMap[book?.id ?? ""] ?? new Set();

  if (!book) {
    return <p className="text-sm text-gray-500">参考書データが未登録です。</p>;
  }

  const done = completed.size;
  const pct = Math.round((done / book.total_problems) * 100);
  const firstUncompleted = findFirstUncompleted(completed, book.total_problems);
  const remainingToQuota = Math.max(0, quota - liveTotal);

  const pageCount = Math.ceil(book.total_problems / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * PAGE_SIZE + 1;
  const end = Math.min(book.total_problems, start + PAGE_SIZE - 1);

  const saveLastBook = (id: string) => {
    try {
      window.localStorage.setItem(LAST_BOOK_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  };

  const handleSelectBook = (nextBookId: string) => {
    setBookId(nextBookId);
    setTwoTapMode(false);
    setTwoTapStart(null);
    onDismissUndo();
    saveLastBook(nextBookId);

    const nextBook = books.find((b) => b.id === nextBookId);
    if (nextBook) {
      const set: Set<number> = completedMap[nextBook.id] ?? new Set();
      const nextNum = findFirstUncompleted(set, nextBook.total_problems) ?? 1;
      setPage(Math.floor((nextNum - 1) / PAGE_SIZE));
      setRangeFrom(String(nextNum));
      setRangeTo(String(Math.min(nextBook.total_problems, nextNum + 4)));
    } else {
      setPage(0);
    }
  };

  const handleQuickComplete = async (count: number) => {
    if (!firstUncompleted || isGuest) return;
    const to = Math.min(book.total_problems, firstUncompleted + count - 1);
    saveLastBook(book.id);

    await onSetRange(book.id, firstUncompleted, to, true, book.total_problems);

    const nextAfter = to + 1;
    if (nextAfter <= book.total_problems) {
      setPage(Math.floor((nextAfter - 1) / PAGE_SIZE));
      setRangeFrom(String(nextAfter));
      setRangeTo(String(Math.min(book.total_problems, nextAfter + 4)));
    }
  };

  const handleProblemClick = (number: number) => {
    if (isGuest) return;
    saveLastBook(book.id);

    if (twoTapMode) {
      if (twoTapStart === null) {
        setTwoTapStart(number);
      } else {
        const from = Math.min(twoTapStart, number);
        const to = Math.max(twoTapStart, number);
        setTwoTapStart(null);
        setTwoTapMode(false);
        void onSetRange(book.id, from, to, true, book.total_problems);
      }
      return;
    }

    onToggleProblem(book.id, number);
  };

  const handleGridMouseDown = (
    event: React.MouseEvent<HTMLButtonElement>,
    number: number,
  ) => {
    if (isGuest || twoTapMode || event.button !== 0) return;
    dragRef.current = {
      active: true,
      targetState: !completed.has(number),
      visited: new Set([number]),
    };
  };

  const handleGridMouseEnter = (number: number) => {
    if (!dragRef.current.active || isGuest || twoTapMode) return;
    if (dragRef.current.visited.has(number)) return;
    dragRef.current.visited.add(number);
    onSetProblemState(book.id, number, dragRef.current.targetState);
  };

  return (
    <div className="space-y-4">
      {/* 参考書選択 ＆ 進捗サマリー */}
      <div className="space-y-2.5 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
        <Select
          value={book.id}
          onChange={(event) => handleSelectBook(event.target.value)}
          aria-label="参考書を選択"
        >
          {books.map((item) => {
            const itemDone = (completedMap[item.id] ?? new Set()).size;
            return (
              <option key={item.id} value={item.id}>
                {item.title}（{itemDone}/{item.total_problems}題）
              </option>
            );
          })}
        </Select>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">
              <span className="tabular text-xl">{done}</span>
              <span className="text-xs font-bold text-gray-500">
                {" "}
                / {book.total_problems} 題
              </span>
              <span className="tabular ml-2 rounded bg-blue-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {pct}%
              </span>
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-gray-600">
              {remainingToQuota > 0
                ? `今日の基準ノルマまであと ${remainingToQuota} 問`
                : "今日の基準ノルマ達成済み！"}
            </p>
          </div>
          <div className="shrink-0 text-right">
            {syncing ? (
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                保存中...
              </span>
            ) : (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                保存済み
              </span>
            )}
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500 transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* ワンタップ連続記録 ＆ 範囲一括操作 */}
      {!isGuest ? (
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
          {firstUncompleted !== null ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800">
                  <Sparkles className="size-3.5 text-blue-600" strokeWidth={2.3} />
                  前回の続きからワンタップ完了
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPage(Math.floor((firstUncompleted - 1) / PAGE_SIZE));
                  }}
                  className="cursor-pointer text-[11px] font-bold text-blue-600 hover:underline"
                >
                  #{firstUncompleted}へ移動
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[1, 3, 5].map((step) => {
                  const toNum = Math.min(
                    book.total_problems,
                    firstUncompleted + step - 1,
                  );
                  const actualCount = toNum - firstUncompleted + 1;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => void handleQuickComplete(step)}
                      className="flex cursor-pointer touch-manipulation flex-col items-center justify-center rounded-lg border border-blue-200 bg-blue-50/80 px-2 py-2.5 text-center transition-all hover:border-blue-500 hover:bg-blue-100 active:scale-95"
                    >
                      <span className="text-xs font-extrabold text-blue-700">
                        +{actualCount}問完了
                      </span>
                      <span className="tabular mt-0.5 text-[10px] font-bold text-gray-600">
                        {firstUncompleted === toNum
                          ? `#${firstUncompleted}`
                          : `#${firstUncompleted}–${toNum}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-700">
              この参考書は全問完了しています！
            </p>
          )}

          {/* 2タップ範囲選択 ＆ 数値範囲指定の切り替えバー */}
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2.5">
            <button
              type="button"
              onClick={() => {
                setTwoTapMode((v) => !v);
                setTwoTapStart(null);
              }}
              className={cn(
                "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors",
                twoTapMode
                  ? "border-amber-500 bg-amber-50 text-amber-900"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
              )}
            >
              <MousePointerClick className="size-3.5" strokeWidth={2.2} />
              {twoTapMode
                ? twoTapStart === null
                  ? "開始番号をタップ…"
                  : `#${twoTapStart} から終了番号をタップ…`
                : "2タップで範囲完了"}
            </button>

            <button
              type="button"
              onClick={() => setShowManualRange((v) => !v)}
              className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-bold text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            >
              番号入力で一括
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  showManualRange && "rotate-180",
                )}
              />
            </button>
          </div>

          {showManualRange ? (
            <div className="flex items-end gap-2 pt-1">
              <div className="flex-1">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={book.total_problems}
                  value={rangeFrom}
                  onChange={(event) => setRangeFrom(event.target.value)}
                  aria-label="開始番号"
                  className="h-9 text-center tabular"
                />
              </div>
              <span className="pb-2 text-xs text-gray-500">〜</span>
              <div className="flex-1">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={book.total_problems}
                  value={rangeTo}
                  onChange={(event) => setRangeTo(event.target.value)}
                  aria-label="終了番号"
                  className="h-9 text-center tabular"
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                className="h-9 shrink-0"
                onClick={() =>
                  void onSetRange(
                    book.id,
                    Number(rangeFrom),
                    Number(rangeTo),
                    true,
                    book.total_problems,
                  )
                }
              >
                完了
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="h-9 shrink-0 px-3"
                aria-label="範囲のチェックを外す"
                onClick={() =>
                  void onSetRange(
                    book.id,
                    Number(rangeFrom),
                    Number(rangeTo),
                    false,
                    book.total_problems,
                  )
                }
              >
                解除
              </Button>
            </div>
          ) : null}

          {undoBatch && undoBatch.bookId === book.id ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs">
              <span className="font-bold text-blue-900">{undoBatch.label}</span>
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-white px-2.5 py-1 font-extrabold text-blue-700 shadow-sm ring-1 ring-blue-300 hover:bg-blue-100"
              >
                <RotateCcw className="size-3" strokeWidth={2.5} />
                元に戻す
              </button>
            </div>
          ) : null}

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

      {/* 問題番号グリッド */}
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
        <div className="flex items-end justify-between gap-3">
          <SectionHeading
            title="問題一覧"
            description={
              twoTapMode
                ? "開始番号と終了番号を2つタップしてください"
                : "タップで完了 / 解除（青枠が次の未完了問題）"
            }
          />
          {pageCount > 1 ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="前の100問"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 shadow-sm transition-colors hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-30"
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
                onClick={() => setPage(currentPage + 1)}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 shadow-sm transition-colors hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-30"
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
            const isNext = number === firstUncompleted;
            const isTwoTapAnchor = twoTapMode && twoTapStart === number;

            return (
              <button
                key={number}
                type="button"
                disabled={isGuest}
                aria-pressed={isDone}
                aria-label={`第${number}問 ${isDone ? "完了" : "未完了"}`}
                onClick={() => handleProblemClick(number)}
                onMouseDown={(event) => handleGridMouseDown(event, number)}
                onMouseEnter={() => handleGridMouseEnter(number)}
                className={cn(
                  "tabular relative flex h-9 cursor-pointer touch-manipulation select-none items-center justify-center rounded-md border text-[11px] font-bold transition-transform active:scale-95",
                  isTwoTapAnchor
                    ? "border-amber-500 bg-amber-400 text-amber-950 ring-2 ring-amber-400/50"
                    : isDone
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : isNext
                        ? "border-blue-500 bg-blue-50/70 text-blue-800 ring-2 ring-blue-400/40"
                        : "border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700",
                  isGuest && "cursor-not-allowed opacity-60",
                )}
              >
                {number}
                {isDone ? (
                  <Check
                    className="pointer-events-none absolute right-0.5 top-0.5 size-2 text-white"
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

function RankingPanel({
  ranking,
  quota,
  username,
  liveTotal,
}: Props & { liveTotal: number }) {
  const mergedRanking = useMemo(() => {
    const updated = ranking.map((entry) =>
      entry.username === username
        ? {
            ...entry,
            total: liveTotal,
            belowQuota: liveTotal < quota,
          }
        : entry,
    );
    updated.sort((a, b) => b.total - a.total);
    return updated.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [ranking, username, liveTotal, quota]);

  if (mergedRanking.length === 0) {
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
        {mergedRanking.map((entry) => {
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