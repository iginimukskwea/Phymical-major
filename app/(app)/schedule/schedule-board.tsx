"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarDays, CalendarPlus, Clock, Pencil, Trash2 } from "lucide-react";
import { deleteSchedule, saveSchedule } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PageTitle, Panel } from "@/components/ui/panel";
import { formatScheduleDate, formatTime, jstDateString } from "@/lib/norma";
import { cn } from "@/lib/utils";
import type { Schedule } from "@/lib/types";

/** 予定タイトルから科目ラベルを推定する (物/化/生/数/Mtg)。 */
function subjectTags(title: string): { label: string; className: string }[] {
  const tags: { label: string; className: string }[] = [];
  if (/物理|力学|電磁|波動|光|熱/.test(title)) {
    tags.push({ label: "物", className: "bg-blue-600 text-white" });
  }
  if (/化学|有機|無機|反応/.test(title)) {
    tags.push({ label: "化", className: "bg-emerald-600 text-white" });
  }
  if (/生物|遺伝|細胞|生態/.test(title)) {
    tags.push({ label: "生", className: "bg-lime-600 text-white" });
  }
  if (/数学|数理|計算|確率/.test(title)) {
    tags.push({ label: "数", className: "bg-violet-600 text-white" });
  }
  if (/mtg|ミーティング|会議|面談|打合/i.test(title)) {
    tags.push({ label: "Mtg", className: "bg-gray-600 text-white" });
  }
  if (/テスト|模試|試験|演習/.test(title)) {
    tags.push({ label: "演習", className: "bg-amber-500 text-white" });
  }
  return tags.slice(0, 3);
}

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
    <div className="space-y-4">
      <PageTitle
        icon={CalendarDays}
        title="予定"
        subtitle="全員で共有されるスケジュールです。"
        action={
          !readOnly ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCreating(true);
                setEditing(null);
              }}
            >
              <CalendarPlus className="pointer-events-none size-4" strokeWidth={2.5} />
              追加
            </Button>
          ) : null
        }
      />

      {creating || editing ? (
        <Panel>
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
          className="space-y-4 px-4 py-4"
        >
          <p className="text-sm font-bold text-gray-900">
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
            <p className="text-xs font-bold text-accent" role="alert">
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
        </Panel>
      ) : null}

      {groups.length === 0 ? (
        <Panel>
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            予定はまだありません。
          </p>
        </Panel>
      ) : (
        <div className="space-y-4">
          {groups.map(([date, items]) => {
            const isToday = date === jstDateString();
            return (
              <Panel key={date}>
                <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-100 px-4 py-2">
                  <CalendarDays
                    className="pointer-events-none size-4 text-blue-600"
                    strokeWidth={2.2}
                  />
                  <h2 className="text-sm font-bold tracking-tight text-gray-900">
                    {formatScheduleDate(date)}
                  </h2>
                  {isToday ? (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      今日
                    </span>
                  ) : null}
                  <span className="ml-auto text-[11px] font-bold text-gray-400">
                    {items.length}件
                  </span>
                </div>

                <ul className="space-y-2 p-3">
                  {items.map((schedule) => (
                    <li
                      key={schedule.id}
                      className="flex items-start gap-2 rounded-lg border-y border-r border-gray-200 border-l-4 border-l-blue-600 bg-blue-50 px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Clock
                            className="pointer-events-none size-3 text-blue-700"
                            strokeWidth={2.4}
                          />
                          <span className="tabular text-[11px] font-bold text-blue-700">
                            {formatTime(schedule.start_time) || "–"}
                            {schedule.end_time
                              ? `–${formatTime(schedule.end_time)}`
                              : ""}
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

                      {!readOnly ? (
                        <span className="flex shrink-0 items-center">
                          <button
                            type="button"
                            aria-label="編集"
                            onClick={() => {
                              setEditing(schedule);
                              setCreating(false);
                            }}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white hover:text-blue-700"
                          >
                            <Pencil
                              className="pointer-events-none size-4"
                              strokeWidth={2}
                            />
                          </button>
                          <button
                            type="button"
                            aria-label="削除"
                            disabled={pending}
                            onClick={() => {
                              if (!confirm(`「${schedule.title}」を削除しますか？`))
                                return;
                              startTransition(async () => {
                                await deleteSchedule(schedule.id);
                              });
                            }}
                            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white hover:text-accent"
                          >
                            <Trash2
                              className="pointer-events-none size-4"
                              strokeWidth={2}
                            />
                          </button>
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
