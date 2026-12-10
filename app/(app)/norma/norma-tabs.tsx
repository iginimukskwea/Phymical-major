"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  MousePointerClick,
  Repeat,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { syncProblemBatch, type ProblemChange } from "./actions";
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

type ProblemStatus = {
  laps: number;
  isWeak: boolean;
};

type BookProblemMap = {
  [problemNumber: number]: ProblemStatus;
};

type StateMap = {
  [bookId: string]: BookProblemMap;
};

type TapMode = "normal" | "lapUp" | "weak";
type FilterMode = "all" | "weak" | "uncompleted" | "multiLap";

type UndoBatch = {
  bookId: string;
  label: string;
  previousBookMap: BookProblemMap;
  changes: ProblemChange[];
};

function buildStateMap(records: NormaRecord[]): StateMap {
  const map: StateMap = {};
  for (const record of records) {
    if (!map[record.book_id]) {
      map[record.book_id] = {};
    }
    const laps =
      typeof record.laps === "number" && record.laps >= 1 ? record.laps : 1;
    map[record.book_id][record.problem_number] = {
      laps,
      isWeak: Boolean(record.is_weak),
    };
  }
  return map;
}

function cloneBookMap(src: BookProblemMap | undefined): BookProblemMap {
  const copy: BookProblemMap = {};
  if (!src) return copy;
  for (const [k, v] of Object.entries(src)) {
    copy[Number(k)] = { laps: v.laps, isWeak: v.isWeak };
  }
  return copy;
}

function findFirstWithLaps(
  bookMap: BookProblemMap,
  totalProblems: number,
  targetLaps: number,
): number | null {
  for (let n = 1; n <= totalProblems; n++) {
    const laps = bookMap[n]?.laps ?? 0;
    if (laps === targetLaps) return n;
  }
  return null;
}

export function NormaTabs(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState("record" as "record" | "ranking");
  const [stateMap, setStateMap] = useState(() => buildStateMap(props.records));
  const [syncingCount, setSyncingCount] = useState(0);
  const [message, setMessage] = useState(null as string | null);
  const [undoBatch, setUndoBatch] = useState(null as UndoBatch | null);

  const initialPending: { [key: string]: ProblemChange } = {};
  const pendingOpsRef = useRef(initialPending);
  const timerRef = useRef(null as number | null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (
      Object.keys(pendingOpsRef.current).length === 0 &&
      syncingCount === 0
    ) {
      setStateMap(buildStateMap(props.records));
    }
  }, [props.records, syncingCount]);

  // 完了済み問題数（1周以上完了したユニーク問題数）
  const liveTotal = useMemo(() => {
    let sum = 0;
    for (const bookMap of Object.values(stateMap)) {
      for (const status of Object.values(bookMap)) {
        if (status.laps >= 1) sum += 1;
      }
    }
    return sum;
  }, [stateMap]);

  const flushPending = useCallback(async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const entries = Object.entries(pendingOpsRef.current);
    if (entries.length === 0) return;

    const batch = entries.map(([, val]) => val);
    pendingOpsRef.current = {};
    dirtyRef.current = true;

    setSyncingCount((c) => c + 1);
    const res = await syncProblemBatch(batch);
    setSyncingCount((c) => Math.max(0, c - 1));

    if (res.error) {
      setMessage(res.error);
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

  const applyChanges = useCallback(
    (
      bookId: string,
      changes: ProblemChange[],
      undoLabel?: string,
      immediate = false,
    ) => {
      if (props.isGuest || changes.length === 0) return;
      setMessage(null);

      setStateMap((prev) => {
        const currentBookMap = prev[bookId] ?? {};
        const snapshot = undoLabel ? cloneBookMap(currentBookMap) : null;
        const nextBookMap = cloneBookMap(currentBookMap);
        const reverseChanges: ProblemChange[] = [];

        for (const ch of changes) {
          const prevStatus = currentBookMap[ch.problemNumber] ?? {
            laps: 0,
            isWeak: false,
          };
          if (
            prevStatus.laps !== ch.laps ||
            prevStatus.isWeak !== ch.isWeak
          ) {
            reverseChanges.push({
              bookId,
              problemNumber: ch.problemNumber,
              laps: prevStatus.laps,
              isWeak: prevStatus.isWeak,
            });
          }

          if (ch.laps >= 1) {
            nextBookMap[ch.problemNumber] = {
              laps: ch.laps,
              isWeak: ch.isWeak,
            };
          } else {
            delete nextBookMap[ch.problemNumber];
          }

          pendingOpsRef.current[`${bookId}:${ch.problemNumber}`] = ch;
        }

        if (snapshot && undoLabel && reverseChanges.length > 0) {
          setUndoBatch({
            bookId,
            label: undoLabel,
            previousBookMap: snapshot,
            changes: reverseChanges,
          });
        }

        return { ...prev, [bookId]: nextBookMap };
      });

      if (immediate) {
        void flushPending();
      } else {
        scheduleFlush();
      }
    },
    [props.isGuest, flushPending, scheduleFlush],
  );

  const handleUndo = useCallback(() => {
    if (!undoBatch || props.isGuest) return;
    const target = undoBatch;
    setUndoBatch(null);
    setMessage(null);

    setStateMap((prev) => ({
      ...prev,
      [target.bookId]: cloneBookMap(target.previousBookMap),
    }));

    for (const ch of target.changes) {
      pendingOpsRef.current[`${ch.bookId}:${ch.problemNumber}`] = ch;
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
          stateMap={stateMap}
          quota={props.quota}
          liveTotal={liveTotal}
          isGuest={props.isGuest}
          syncing={syncingCount > 0}
          message={message}
          undoBatch={undoBatch}
          onDismissUndo={() => setUndoBatch(null)}
          onUndo={handleUndo}
          onApplyChanges={applyChanges}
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
  stateMap,
  quota,
  liveTotal,
  isGuest,
  syncing,
  message,
  undoBatch,
  onDismissUndo,
  onUndo,
  onApplyChanges,
}: {
  books: NormaBook[];
  stateMap: StateMap;
  quota: number;
  liveTotal: number;
  isGuest: boolean;
  syncing: boolean;
  message: string | null;
  undoBatch: UndoBatch | null;
  onDismissUndo: () => void;
  onUndo: () => void;
  onApplyChanges: (
    bookId: string,
    changes: ProblemChange[],
    undoLabel?: string,
    immediate?: boolean,
  ) => void;
}) {
  const [bookId, setBookId] = useState(() => books[0]?.id ?? "");
  const [tapMode, setTapMode] = useState("normal" as TapMode);
  const [filterMode, setFilterMode] = useState("all" as FilterMode);
  const [rangeFrom, setRangeFrom] = useState("1");
  const [rangeTo, setRangeTo] = useState("5");
  const [page, setPage] = useState(0);
  const [twoTapMode, setTwoTapMode] = useState(false);
  const [twoTapStart, setTwoTapStart] = useState(null as number | null);
  const [showManualRange, setShowManualRange] = useState(false);

  const initializedBookRef = useRef(false);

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
      // ignore
    }

    setBookId(targetBook.id);
    const bMap = stateMap[targetBook.id] ?? {};
    const firstNext = findFirstWithLaps(bMap, targetBook.total_problems, 0) ?? 1;
    setPage(Math.floor((firstNext - 1) / PAGE_SIZE));
    setRangeFrom(String(firstNext));
    setRangeTo(String(Math.min(targetBook.total_problems, firstNext + 4)));
  }, [books, stateMap]);

  const book = books.find((item) => item.id === bookId) ?? books[0];
  const bookMap: BookProblemMap = stateMap[book?.id ?? ""] ?? {};

  if (!book) {
    return <p className="text-sm text-gray-500">参考書データが未登録です。</p>;
  }

  // 参考書内の統計を計算
  let doneCount = 0;
  let lap1OnlyCount = 0;
  let multiLapCount = 0;
  let weakCount = 0;
  const weakPages = new Set<number>();

  for (let n = 1; n <= book.total_problems; n++) {
    const st = bookMap[n];
    if (!st) continue;
    if (st.laps >= 1) doneCount += 1;
    if (st.laps === 1) lap1OnlyCount += 1;
    if (st.laps >= 2) multiLapCount += 1;
    if (st.isWeak) {
      weakCount += 1;
      weakPages.add(Math.floor((n - 1) / PAGE_SIZE));
    }
  }

  const pct = Math.round((doneCount / book.total_problems) * 100);
  const remainingToQuota = Math.max(0, quota - liveTotal);

  // 「+1周」モードのときは1周済みの先頭、それ以外は未完了(0周)の先頭をターゲットにする
  const targetStartNum =
    tapMode === "lapUp"
      ? findFirstWithLaps(bookMap, book.total_problems, 1) ??
        findFirstWithLaps(bookMap, book.total_problems, 0)
      : findFirstWithLaps(bookMap, book.total_problems, 0);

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
    setFilterMode("all");
    onDismissUndo();
    saveLastBook(nextBookId);

    const nextBook = books.find((b) => b.id === nextBookId);
    if (nextBook) {
      const bMap = stateMap[nextBook.id] ?? {};
      const nextNum = findFirstWithLaps(bMap, nextBook.total_problems, 0) ?? 1;
      setPage(Math.floor((nextNum - 1) / PAGE_SIZE));
      setRangeFrom(String(nextNum));
      setRangeTo(String(Math.min(nextBook.total_problems, nextNum + 4)));
    } else {
      setPage(0);
    }
  };

  const buildRangeChanges = (
    from: number,
    to: number,
    modeOverride?: "complete" | "uncomplete" | "lapUp" | "weakOn" | "weakOff",
  ): ProblemChange[] => {
    const s = Math.max(1, Math.min(from, to));
    const e = Math.min(book.total_problems, Math.max(from, to));
    const changes: ProblemChange[] = [];

    for (let n = s; n <= e; n++) {
      const cur = bookMap[n] ?? { laps: 0, isWeak: false };
      if (modeOverride === "uncomplete") {
        changes.push({ bookId: book.id, problemNumber: n, laps: 0, isWeak: false });
      } else if (modeOverride === "complete") {
        changes.push({
          bookId: book.id,
          problemNumber: n,
          laps: Math.max(1, cur.laps),
          isWeak: cur.isWeak,
        });
      } else if (modeOverride === "lapUp" || tapMode === "lapUp") {
        changes.push({
          bookId: book.id,
          problemNumber: n,
          laps: cur.laps + 1,
          isWeak: cur.isWeak,
        });
      } else if (modeOverride === "weakOn" || tapMode === "weak") {
        changes.push({
          bookId: book.id,
          problemNumber: n,
          laps: Math.max(1, cur.laps),
          isWeak: true,
        });
      } else if (modeOverride === "weakOff") {
        changes.push({
          bookId: book.id,
          problemNumber: n,
          laps: cur.laps,
          isWeak: false,
        });
      } else {
        changes.push({
          bookId: book.id,
          problemNumber: n,
          laps: Math.max(1, cur.laps),
          isWeak: cur.isWeak,
        });
      }
    }
    return changes;
  };

  const handleQuickStep = (count: number) => {
    if (!targetStartNum || isGuest) return;
    const to = Math.min(book.total_problems, targetStartNum + count - 1);
    saveLastBook(book.id);

    const isLap2Mode = tapMode === "lapUp";
    const changes = buildRangeChanges(
      targetStartNum,
      to,
      isLap2Mode ? "lapUp" : "complete",
    );
    const labelRange =
      targetStartNum === to ? `#${targetStartNum}` : `#${targetStartNum}〜${to}`;
    const label = isLap2Mode
      ? `${labelRange}の周回数を +1周 しました`
      : `${labelRange}を完了にしました`;

    onApplyChanges(book.id, changes, label, true);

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

    // 2タップ範囲指定モード中
    if (twoTapMode) {
      if (twoTapStart === null) {
        setTwoTapStart(number);
      } else {
        const from = Math.min(twoTapStart, number);
        const to = Math.max(twoTapStart, number);
        setTwoTapStart(null);
        setTwoTapMode(false);
        const changes = buildRangeChanges(from, to);
        const labelRange = from === to ? `#${from}` : `#${from}〜${to}`;
        const actionDesc =
          tapMode === "lapUp"
            ? "の周回数を +1周 しました"
            : tapMode === "weak"
              ? "を苦手登録しました"
              : "を完了にしました";
        onApplyChanges(book.id, changes, `${labelRange}${actionDesc}`, true);
      }
      return;
    }

    const cur = bookMap[number] ?? { laps: 0, isWeak: false };

    if (tapMode === "lapUp") {
      // 周回アップモード: タップごとに 1周 → 2周 → 3周...
      onApplyChanges(book.id, [
        {
          bookId: book.id,
          problemNumber: number,
          laps: cur.laps + 1,
          isWeak: cur.isWeak,
        },
      ]);
      return;
    }

    if (tapMode === "weak") {
      // 苦手マークモード: 苦手 ON/OFF を切り替え（未完了なら1周完了にして苦手ON）
      const nextWeak = !cur.isWeak;
      const nextLaps = nextWeak ? Math.max(1, cur.laps) : cur.laps;
      onApplyChanges(book.id, [
        {
          bookId: book.id,
          problemNumber: number,
          laps: nextLaps,
          isWeak: nextWeak,
        },
      ]);
      return;
    }

    // 通常モード: 未完了 → 1周完了 / 完了済み → 未完了に解除
    if (cur.laps >= 1) {
      onApplyChanges(book.id, [
        { bookId: book.id, problemNumber: number, laps: 0, isWeak: false },
      ]);
    } else {
      onApplyChanges(book.id, [
        { bookId: book.id, problemNumber: number, laps: 1, isWeak: false },
      ]);
    }
  };

  return (
    <div className="space-y-4">
      {/* 参考書選択 ＆ 周回・苦手サマリー */}
      <div className="space-y-2.5 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
        <Select
          value={book.id}
          onChange={(event) => handleSelectBook(event.target.value)}
          aria-label="参考書を選択"
        >
          {books.map((item) => {
            const bMap = stateMap[item.id] ?? {};
            let itemDone = 0;
            let itemMulti = 0;
            let itemWeak = 0;
            for (const st of Object.values(bMap)) {
              if (st.laps >= 1) itemDone += 1;
              if (st.laps >= 2) itemMulti += 1;
              if (st.isWeak) itemWeak += 1;
            }
            const extra: string[] = [];
            if (itemMulti > 0) extra.push(`2周+${itemMulti}`);
            if (itemWeak > 0) extra.push(`苦手${itemWeak}`);
            return (
              <option key={item.id} value={item.id}>
                {item.title}（{itemDone}/{item.total_problems}題
                {extra.length > 0 ? ` · ${extra.join(" / ")}` : ""}）
              </option>
            );
          })}
        </Select>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">
              <span className="tabular text-xl">{doneCount}</span>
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

        {/* 1周目 / 2周目+ / 苦手 の内訳バッジ */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200">
            1周のみ {lap1OnlyCount}題
          </span>
          <button
            type="button"
            onClick={() =>
              setFilterMode((m) => (m === "multiLap" ? "all" : "multiLap"))
            }
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ring-1 transition-colors",
              filterMode === "multiLap"
                ? "bg-emerald-600 text-white ring-emerald-600"
                : "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100",
            )}
          >
            <Repeat className="size-3" strokeWidth={2.3} />
            2周目+ {multiLapCount}題
          </button>
          <button
            type="button"
            onClick={() =>
              setFilterMode((m) => (m === "weak" ? "all" : "weak"))
            }
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ring-1 transition-colors",
              filterMode === "weak"
                ? "bg-amber-500 text-white ring-amber-500"
                : "bg-amber-50 text-amber-800 ring-amber-300 hover:bg-amber-100",
            )}
          >
            <AlertTriangle className="size-3" strokeWidth={2.3} />
            苦手 {weakCount}題
          </button>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-500 transition-[width] duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* タップ操作モード切替 ＆ ワンタップ連続記録 */}
      {!isGuest ? (
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
          <div>
            <p className="mb-1.5 text-[11px] font-bold text-gray-500">
              タップしたときの動作を選択
            </p>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setTapMode("normal");
                  setTwoTapMode(false);
                  setTwoTapStart(null);
                }}
                className={cn(
                  "flex h-9 cursor-pointer items-center justify-center gap-1 rounded-md text-xs font-bold transition-all",
                  tapMode === "normal"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900",
                )}
              >
                <Check className="size-3.5" strokeWidth={2.5} />
                1周完了/解除
              </button>
              <button
                type="button"
                onClick={() => {
                  setTapMode("lapUp");
                  setTwoTapMode(false);
                  setTwoTapStart(null);
                }}
                className={cn(
                  "flex h-9 cursor-pointer items-center justify-center gap-1 rounded-md text-xs font-bold transition-all",
                  tapMode === "lapUp"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900",
                )}
              >
                <Repeat className="size-3.5" strokeWidth={2.5} />
                +1周する
              </button>
              <button
                type="button"
                onClick={() => {
                  setTapMode("weak");
                  setTwoTapMode(false);
                  setTwoTapStart(null);
                }}
                className={cn(
                  "flex h-9 cursor-pointer items-center justify-center gap-1 rounded-md text-xs font-bold transition-all",
                  tapMode === "weak"
                    ? "bg-amber-500 text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900",
                )}
              >
                <AlertTriangle className="size-3.5" strokeWidth={2.5} />
                苦手マーク
              </button>
            </div>
          </div>

          {tapMode !== "weak" && targetStartNum !== null ? (
            <div className="space-y-2 border-t border-gray-100 pt-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800">
                  <Sparkles
                    className={cn(
                      "size-3.5",
                      tapMode === "lapUp" ? "text-emerald-600" : "text-blue-600",
                    )}
                    strokeWidth={2.3}
                  />
                  {tapMode === "lapUp"
                    ? "2周目の続きからワンタップ追加"
                    : "前回の続きからワンタップ完了"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPage(Math.floor((targetStartNum - 1) / PAGE_SIZE));
                  }}
                  className="cursor-pointer text-[11px] font-bold text-blue-600 hover:underline"
                >
                  #{targetStartNum}へ移動
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[1, 3, 5].map((step) => {
                  const toNum = Math.min(
                    book.total_problems,
                    targetStartNum + step - 1,
                  );
                  const actualCount = toNum - targetStartNum + 1;
                  const isLap2 = tapMode === "lapUp";
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => handleQuickStep(step)}
                      className={cn(
                        "flex cursor-pointer touch-manipulation flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-all active:scale-95",
                        isLap2
                          ? "border-emerald-200 bg-emerald-50/80 hover:border-emerald-500 hover:bg-emerald-100"
                          : "border-blue-200 bg-blue-50/80 hover:border-blue-500 hover:bg-blue-100",
                      )}
                    >
                      <span
                        className={cn(
                          "text-xs font-extrabold",
                          isLap2 ? "text-emerald-700" : "text-blue-700",
                        )}
                      >
                        {isLap2 ? `+${actualCount}問を+1周` : `+${actualCount}問完了`}
                      </span>
                      <span className="tabular mt-0.5 text-[10px] font-bold text-gray-600">
                        {targetStartNum === toNum
                          ? `#${targetStartNum}`
                          : `#${targetStartNum}–${toNum}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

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
                : tapMode === "lapUp"
                  ? "2タップで範囲+1周"
                  : tapMode === "weak"
                    ? "2タップで範囲苦手登録"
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
            <div className="space-y-2 pt-1">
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
                  onClick={() => {
                    const f = Number(rangeFrom);
                    const t = Number(rangeTo);
                    if (!Number.isFinite(f) || !Number.isFinite(t)) return;
                    const s = Math.max(1, Math.min(f, t));
                    const e = Math.min(book.total_problems, Math.max(f, t));
                    const changes = buildRangeChanges(s, e);
                    onApplyChanges(
                      book.id,
                      changes,
                      `${s}〜${e}番を一括更新しました`,
                      true,
                    );
                  }}
                >
                  実行
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-9 shrink-0 px-3"
                  onClick={() => {
                    const f = Number(rangeFrom);
                    const t = Number(rangeTo);
                    if (!Number.isFinite(f) || !Number.isFinite(t)) return;
                    const s = Math.max(1, Math.min(f, t));
                    const e = Math.min(book.total_problems, Math.max(f, t));
                    const changes = buildRangeChanges(s, e, "uncomplete");
                    onApplyChanges(
                      book.id,
                      changes,
                      `${s}〜${e}番を未完了に戻しました`,
                      true,
                    );
                  }}
                >
                  解除
                </Button>
              </div>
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

      {/* 問題番号グリッド（周回数色分け ＋ 苦手強調 ＋ フィルタ） */}
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-md">
        <div className="flex items-end justify-between gap-3">
          <SectionHeading
            title="問題一覧"
            description={
              twoTapMode
                ? "開始番号と終了番号を2つタップしてください"
                : tapMode === "lapUp"
                  ? "タップするたびに 1周 → 2周 → 3周 と増えます"
                  : tapMode === "weak"
                    ? "タップで「苦」マークの ON / OFF を切り替えます"
                    : "色で周回数、オレンジ枠「苦」で苦手が一目でわかります"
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

        {/* 絞り込みチップ ＆ 凡例 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-y border-gray-100 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: "all", label: "すべて" },
              { id: "weak", label: `苦手のみ (${weakCount})` },
              { id: "uncompleted", label: "未完了" },
              { id: "multiLap", label: `2周+ (${multiLapCount})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilterMode(item.id as FilterMode)}
                className={cn(
                  "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                  filterMode === item.id
                    ? "bg-gray-900 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500">
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-xs bg-blue-600" />
              1周
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-xs bg-emerald-600" />
              2周
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded-xs bg-violet-600" />
              3周+
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex size-3 items-center justify-center rounded-xs bg-amber-500 text-[8px] text-white">
                苦
              </span>
              苦手
            </span>
          </div>
        </div>

        {/* 苦手フィルタ中、他ページに苦手がある場合のジャンプ案内 */}
        {filterMode === "weak" && pageCount > 1 && weakPages.size > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
            <span>苦手があるページ:</span>
            {Array.from(weakPages)
              .sort((a, b) => a - b)
              .map((pIdx) => {
                const pStart = pIdx * PAGE_SIZE + 1;
                const pEnd = Math.min(book.total_problems, (pIdx + 1) * PAGE_SIZE);
                return (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => setPage(pIdx)}
                    className={cn(
                      "cursor-pointer rounded px-2 py-0.5 tabular",
                      pIdx === currentPage
                        ? "bg-amber-500 text-white"
                        : "bg-white text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100",
                    )}
                  >
                    {pStart}–{pEnd}
                  </button>
                );
              })}
          </div>
        ) : null}

        <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
          {Array.from({ length: end - start + 1 }, (_, index) => {
            const number = start + index;
            const status = bookMap[number];
            const laps = status?.laps ?? 0;
            const isWeak = Boolean(status?.isWeak);
            const isNext = number === targetStartNum && tapMode !== "weak";
            const isTwoTapAnchor = twoTapMode && twoTapStart === number;

            const dimmed =
              (filterMode === "weak" && !isWeak) ||
              (filterMode === "uncompleted" && laps >= 1) ||
              (filterMode === "multiLap" && laps < 2);

            return (
              <button
                key={number}
                type="button"
                disabled={isGuest}
                aria-pressed={laps >= 1}
                aria-label={`第${number}問 ${laps}周${isWeak ? " 苦手" : ""}`}
                onClick={() => handleProblemClick(number)}
                className={cn(
                  "tabular relative flex h-10 cursor-pointer touch-manipulation select-none items-center justify-center rounded-md border text-[11px] font-bold transition-all active:scale-95",
                  isTwoTapAnchor
                    ? "border-amber-500 bg-amber-300 text-amber-950 ring-2 ring-amber-500"
                    : laps >= 3
                      ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                      : laps === 2
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : laps === 1
                          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                          : isNext
                            ? "border-blue-500 bg-blue-50/70 text-blue-800 ring-2 ring-blue-400/40"
                            : "border-gray-300 bg-white text-gray-600 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700",
                  isWeak && !isTwoTapAnchor && "ring-2 ring-amber-400 border-amber-400",
                  dimmed && "opacity-20",
                  isGuest && "cursor-not-allowed opacity-60",
                )}
              >
                {number}

                {/* 左上：苦手バッジ */}
                {isWeak ? (
                  <span className="pointer-events-none absolute -left-1 -top-1 flex size-3.5 items-center justify-center rounded-sm bg-amber-500 text-[9px] font-extrabold leading-none text-white shadow-xs">
                    苦
                  </span>
                ) : null}

                {/* 右上：周回数バッジ or 1周完了チェック */}
                {laps >= 2 ? (
                  <span className="pointer-events-none absolute right-0.5 top-0.5 rounded-xs bg-white/95 px-1 text-[8px] font-extrabold leading-tight text-gray-900">
                    {laps}周
                  </span>
                ) : laps === 1 ? (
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