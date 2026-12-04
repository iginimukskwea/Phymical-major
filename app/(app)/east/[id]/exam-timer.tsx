"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function storageKey(testId: string) {
  return `east-timer:${testId}`;
}

export function ExamTimer({
  testId,
  durationMinutes,
  alreadySubmitted,
}: {
  testId: string;
  durationMinutes: number;
  alreadySubmitted: boolean;
}) {
  const total = durationMinutes * 60;
  const [remaining, setRemaining] = useState(total);
  const [running, setRunning] = useState(false);
  const [started, setStarted] = useState(false);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey(testId));
    if (saved) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= total) {
        setRemaining(parsed);
        setStarted(parsed < total);
      }
    }
  }, [testId, total]);

  useEffect(() => {
    if (!started) return;
    window.localStorage.setItem(storageKey(testId), String(remaining));
  }, [remaining, started, testId]);

  const stop = useCallback(() => {
    if (tick.current) {
      clearInterval(tick.current);
      tick.current = null;
    }
    setRunning(false);
  }, []);

  useEffect(() => {
    if (!running) return;
    tick.current = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          stop();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
      tick.current = null;
    };
  }, [running, stop]);

  const reset = () => {
    stop();
    setRemaining(total);
    setStarted(false);
    window.localStorage.removeItem(storageKey(testId));
  };

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const expired = remaining === 0;
  const ratio = total > 0 ? remaining / total : 0;
  const low = ratio <= 0.2;
  const display = alreadySubmitted ? "提出済" : `${minutes}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-md">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs font-medium text-gray-600">
          <Timer className="size-4" strokeWidth={1.75} />
          制限時間 {durationMinutes} 分
        </span>
        <span
          className={cn(
            "tabular text-2xl font-semibold tracking-tight",
            alreadySubmitted
              ? "text-gray-500"
              : expired
                ? "text-accent"
                : low
                  ? "text-accent"
                  : "text-gray-900",
          )}
          aria-live="polite"
        >
          {display}
        </span>
      </div>

      <div className="h-1 w-full overflow-hidden rounded-sm bg-line-strong">
        <div
          className={cn(
            "h-full rounded-sm transition-[width] duration-1000 ease-linear",
            expired || low ? "bg-accent" : "bg-gray-500",
          )}
          style={{ width: `${Math.max(0, ratio * 100)}%` }}
        />
      </div>

      {expired ? (
        <p className="text-xs font-medium text-accent">
          制限時間が終了しました。解答用紙を提出してください。
        </p>
      ) : null}

      <div className="flex gap-2">
        {alreadySubmitted ? (
          <Button variant="secondary" size="sm" onClick={reset} className="flex-1">
            <RotateCcw className="pointer-events-none size-4" strokeWidth={1.75} />
            タイマーをリセット
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (expired) return;
                setStarted(true);
                setRunning((value) => !value);
              }}
              disabled={expired}
              className="flex-1"
            >
              {running ? (
                <>
                  <Pause className="size-4" strokeWidth={2} />
                  一時停止
                </>
              ) : (
                <>
                  <Play className="size-4" strokeWidth={2} />
                  開始
                </>
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} aria-label="タイマーをリセット">
              <RotateCcw className="pointer-events-none size-4" strokeWidth={1.75} />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
