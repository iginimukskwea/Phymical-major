"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarPlus, Clock, Pencil, Trash2 } from "lucide-react";
import { deleteSchedule, saveSchedule } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/primitives";
import { formatScheduleDate, formatTime, jstDateString } from "@/lib/norma";
import { cn } from "@/lib/utils";
import type { Schedule } from "@/lib/types";

export function ScheduleBoard({
  schedules,
  readOnly,
}: {
  schedules: Schedule[];
  readOnly: boolean;
}) {
  const [editing, setEditing] = useState<Schedule | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, Schedule[]>();
    for (const schedule of schedules) {
      const list = map.get(schedule.date) ?? [];
      list.push(schedule);
      map.set(schedule.date, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [schedules]);

  const close = () => {
    setEditing(null);
    setCreating(false);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">予定</h1>
          <p className="mt-0.5 text-xs text-ink-faint">
            全員で共有されるスケジュールです。
          </p>
        </div>
        {!readOnly ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setCreating(true);
              setEditing(null);
            }}
          >
            <CalendarPlus className="size-4" strokeWidth={2} />
            追加
          </Button>
        ) : null}
      </div>

      {creating || editing ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              try {
                await saveSchedule(formData);
                close();
              } catch (caught) {
                setError(
                  caught instanceof Error ? caught.message : "保存に失敗しました。",
                );
              }
            });
          }}
          className="space-y-4 rounded-lg border border-line-strong bg-surface p-4"
        >
          <p className="text-sm font-semibold">
            {editing ? "予定を編集" : "予定を追加"}
          </p>
          <input type="hidden" name="id" value={editing?.id ?? ""} />

          <Field label="日付">
            <Input
              type="date"
              name="date"
              required
              defaultValue={editing?.date ?? jstDateString()}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="開始">
              <Input
                type="time"
                name="start_time"
                defaultValue={editing?.start_time?.slice(0, 5) ?? ""}
              />
            </Field>
            <Field label="終了">
              <Input
                type="time"
                name="end_time"
                defaultValue={editing?.end_time?.slice(0, 5) ?? ""}
              />
            </Field>
          </div>

          <Field label="予定内容">
            <Input
              name="title"
              required
              maxLength={120}
              placeholder="例: 物理 演習"
              defaultValue={editing?.title ?? ""}
            />
          </Field>

          {error ? (
            <p className="text-xs font-medium text-accent" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={pending}>
              {pending ? "保存中…" : "保存"}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={close}>
              キャンセル
            </Button>
          </div>
        </form>
      ) : null}

      {groups.length === 0 ? (
        <EmptyState
          title="予定はまだありません"
          description={readOnly ? "予定が追加されるとここに表示されます。" : "「追加」から予定を登録できます。"}
        />
      ) : (
        <div className="space-y-6">
          {groups.map(([date, items]) => (
            <section key={date} className="space-y-2">
              <h2
                className={cn(
                  "sticky top-[calc(3.5rem+max(0.75rem,env(safe-area-inset-top)))] z-10 -mx-1 bg-canvas/95 px-1 py-1.5 text-xs font-semibold text-ink-muted backdrop-blur",
                  date === jstDateString() && "text-ink",
                )}
              >
                {formatScheduleDate(date)}
                {date === jstDateString() ? (
                  <span className="ml-1.5 text-[11px] font-medium text-accent">
                    今日
                  </span>
                ) : null}
              </h2>

              <ul className="divide-y divide-line border-y border-line">
                {items.map((schedule) => (
                  <li
                    key={schedule.id}
                    className="flex items-center gap-3 px-1 py-3"
                  >
                    <span className="tabular flex w-[4.5rem] shrink-0 items-center gap-1 text-[11px] text-ink-faint">
                      <Clock className="size-3" strokeWidth={1.75} />
                      {formatTime(schedule.start_time) || "–"}
                      {schedule.end_time ? `–${formatTime(schedule.end_time)}` : ""}
                    </span>
                    <span className="min-w-0 flex-1 text-sm text-ink">
                      {schedule.title}
                    </span>
                    {!readOnly ? (
                      <span className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label="編集"
                          onClick={() => {
                            setEditing(schedule);
                            setCreating(false);
                          }}
                          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-surface-2 hover:text-ink active:scale-[0.98]"
                        >
                          <Pencil className="pointer-events-none size-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          aria-label="削除"
                          disabled={pending}
                          onClick={() => {
                            if (!confirm(`「${schedule.title}」を削除しますか？`)) return;
                            startTransition(async () => {
                              await deleteSchedule(schedule.id);
                            });
                          }}
                          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-accent/10 hover:text-accent active:scale-[0.98]"
                        >
                          <Trash2 className="pointer-events-none size-4" strokeWidth={1.75} />
                        </button>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
