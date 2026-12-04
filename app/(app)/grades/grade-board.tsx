"use client";

import { useState, useTransition } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { createGrade, deleteGrade } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge, EmptyState, Meter } from "@/components/ui/primitives";
import { formatJstShort, jstDateString } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import type { Grade, User } from "@/lib/types";

export function GradeBoard({
  grades,
  users,
  isAdmin,
  viewerName,
}: {
  grades: Grade[];
  users: User[];
  isAdmin: boolean;
  viewerName: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const nameById = new Map(users.map((user) => [user.id, user.username]));

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">成績帳簿</h1>
          <p className="mt-0.5 text-xs text-ink-faint">
            {isAdmin ? "全ユーザーの成績を確認できます。" : "自分に配信された成績です。"}
          </p>
        </div>
        {isAdmin ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setOpen((value) => !value);
              setError(null);
            }}
          >
            <Plus className="pointer-events-none size-4" strokeWidth={2} />
            {open ? "閉じる" : "登録"}
          </Button>
        ) : null}
      </div>

      {isAdmin && open ? (
        <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              try {
                await createGrade(formData);
                setOpen(false);
              } catch (caught) {
                setError(caught instanceof Error ? caught.message : "登録に失敗しました。");
              }
            });
          }}
          className="space-y-4 rounded-lg border border-line-strong bg-surface p-4"
        >
          <p className="text-sm font-semibold">成績を登録・配信</p>

          <Field label="対象ユーザー">
            <Select name="user_id" required defaultValue="">
              <option value="" disabled>
                選択してください
              </option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.username}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="試験名">
            <Input name="test_title" required maxLength={120} placeholder="例: 第3回 物理模試" />
          </Field>

          <div className="grid grid-cols-3 gap-3">
            <Field label="実施日">
              <Input type="date" name="exam_date" required defaultValue={jstDateString()} />
            </Field>
            <Field label="点数">
              <Input type="number" name="score" min={0} required placeholder="78" />
            </Field>
            <Field label="満点">
              <Input type="number" name="max_score" min={1} defaultValue={100} required />
            </Field>
          </div>

          <FileField label="採点済み答案 PDF" name="answer_pdf" accept="application/pdf" />
          <FileField label="模範解答 PDF" name="model_pdf" accept="application/pdf" />

          {error ? (
            <p className="text-xs font-medium text-accent" role="alert">
              {error}
            </p>
          ) : null}

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            {pending ? "配信中…" : "登録して配信"}
          </Button>
        </form>
      ) : null}

      {grades.length === 0 ? (
        <EmptyState
          title="成績はまだありません"
          description={
            isAdmin
              ? "「登録」から採点済み答案・模範解答・点数をセットで配信できます。"
              : "テストが返却されるとここに表示されます。"
          }
        />
      ) : (
        <ul className="space-y-3">
          {grades.map((grade) => {
            const pct = Math.round((grade.score / grade.max_score) * 100);
            return (
              <li
                key={grade.id}
                className="rounded-lg border border-line bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {grade.test_title}
                    </p>
                    <p className="tabular mt-0.5 flex items-center gap-2 text-[11px] text-ink-faint">
                      {formatJstShort(grade.exam_date)}
                      {isAdmin && nameById.get(grade.user_id) ? (
                        <Badge tone="neutral">{nameById.get(grade.user_id)}</Badge>
                      ) : null}
                    </p>
                  </div>
                  <p className="tabular shrink-0 text-right">
                    <span className="text-xl font-semibold text-ink">{grade.score}</span>
                    <span className="text-[11px] text-ink-faint">/{grade.max_score}</span>
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-2.5">
                  <Meter value={pct} className="h-1.5 flex-1" />
                  <span className="tabular w-9 text-right text-[11px] font-medium text-ink-muted">
                    {pct}%
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {grade.answer_pdf_path ? (
                    <FileLink
                      path={grade.answer_pdf_path}
                      label="採点済み答案"
                    />
                  ) : null}
                  {grade.model_pdf_path ? (
                    <FileLink path={grade.model_pdf_path} label="模範解答" />
                  ) : null}
                  {isAdmin ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (!confirm("この成績を削除しますか？")) return;
                        startTransition(async () => {
                          await deleteGrade(grade.id);
                        });
                      }}
                      className="ml-auto inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-transparent px-3 text-xs font-medium text-ink-faint transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent active:scale-[0.98]"
                    >
                      <Trash2 className="pointer-events-none size-3.5" strokeWidth={1.75} />
                      削除
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isAdmin ? (
        <p className="text-[11px] text-ink-faint">{viewerName} 宛の成績を表示しています。</p>
      ) : null}
    </div>
  );
}

function FileLink({ path, label }: { path: string; label: string }) {
  return (
    <a
      href={publicFileUrl(path)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md border border-line-strong bg-surface-2 px-3 text-xs font-medium text-ink transition-colors hover:border-gray-400 hover:bg-surface-2 active:scale-[0.98]"
    >
      <Download className="pointer-events-none size-3.5" strokeWidth={1.75} />
      {label}
    </a>
  );
}

function FileField({
  label,
  name,
  accept,
}: {
  label: string;
  name: string;
  accept: string;
}) {
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-medium text-ink-muted">{label}</span>
      <input
        type="file"
        name={name}
        accept={accept}
        className="block w-full cursor-pointer rounded-md border border-line-strong bg-surface px-3 py-2.5 text-xs text-ink-muted transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink hover:border-gray-400"
      />
    </div>
  );
}
