"use client";

import { useState, useTransition } from "react";
import { ChartNoAxesColumn, Download, Plus, Trash2 } from "lucide-react";
import { createGrade, deleteGrade } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
import { formatJstShort, jstDateString } from "@/lib/norma";
import { publicFileUrl } from "@/lib/storage-url";
import type { Grade, User } from "@/lib/types";

function rateTone(rate: number): "green" | "blue" | "red" {
  return rate >= 80 ? "green" : rate >= 60 ? "blue" : "red";
}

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
    <div className="space-y-4">
      <PageTitle
        icon={ChartNoAxesColumn}
        title="成績帳簿"
        subtitle={
          isAdmin ? "全ユーザーの成績を確認できます。" : "自分に配信された成績です。"
        }
        action={
          isAdmin ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setOpen((value) => !value);
                setError(null);
              }}
            >
              <Plus className="pointer-events-none size-4" strokeWidth={2.5} />
              {open ? "閉じる" : "登録"}
            </Button>
          ) : null
        }
      />

      {isAdmin && open ? (
        <Panel>
          <form
          action={async (formData: FormData) => {
            setError(null);
            startTransition(async () => {
              // 失敗しても例外を投げず、返り値の error を表示する
              const result = await createGrade(formData);
              if (result.error) {
                setError(result.error);
                return;
              }
              setOpen(false);
            });
          }}
          className="space-y-4 px-4 py-4"
        >
          <p className="text-sm font-bold text-gray-900">成績を登録・配信</p>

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
        </Panel>
      ) : null}

      <Panel>
        {grades.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            {isAdmin
              ? "「登録」から採点済み答案・模範解答・点数をセットで配信できます。"
              : "テストが返却されるとここに表示されます。"}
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
                  <th className="w-24 border-b border-gray-200 px-3 py-2 text-right text-[11px] font-bold text-gray-500">
                    得点
                  </th>
                </tr>
              </thead>
              <tbody>
                {grades.map((grade) => {
                  const pct = Math.round((grade.score / grade.max_score) * 100);
                  const owner = nameById.get(grade.user_id);
                  return (
                    <tr
                      key={grade.id}
                      className="border-b border-gray-200 align-top last:border-0"
                    >
                      <td className="px-3 py-3">
                        <p className="line-clamp-2 text-sm font-bold leading-snug text-gray-900">
                          {grade.test_title}
                        </p>
                        {isAdmin && owner ? (
                          <span className="mt-1 inline-flex rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                            {owner}
                          </span>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {grade.answer_pdf_path ? (
                            <FileLink path={grade.answer_pdf_path} label="採点済み答案" />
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
                                  const result = await deleteGrade(grade.id);
                                  if (result.error) setError(result.error);
                                });
                              }}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-bold text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2
                                className="pointer-events-none size-3.5"
                                strokeWidth={2}
                              />
                              削除
                            </button>
                          ) : null}
                        </div>
                      </td>
                      <td className="tabular whitespace-nowrap px-2 py-3 text-[11px] font-medium text-gray-500">
                        {formatJstShort(grade.exam_date)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <span className="tabular text-sm font-bold text-gray-900">
                          {grade.score}
                          <span className="text-[11px] font-bold text-gray-400">
                            /{grade.max_score}
                          </span>
                        </span>
                        <span className="mt-1 flex justify-end">
                          <Pill tone={rateTone(pct)}>{pct}%</Pill>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {!isAdmin ? (
        <p className="text-center text-[11px] font-medium text-blue-100">
          {viewerName} 宛の成績を表示しています。
        </p>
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
      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-gray-300 bg-white px-2 text-[11px] font-bold text-gray-600 transition-colors hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
    >
      <Download className="pointer-events-none size-3.5" strokeWidth={2} />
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
      <span className="block text-xs font-bold text-gray-600">{label}</span>
      <input
        type="file"
        name={name}
        accept={accept}
        className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-600 transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-blue-700 hover:border-blue-500"
      />
    </div>
  );
}
