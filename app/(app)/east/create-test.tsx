"use client";

import { useState, useTransition } from "react";
import { Plus, Upload } from "lucide-react";
import { createTest } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

export function CreateTest() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus className="pointer-events-none size-4" strokeWidth={2} />
        テストを配信
      </Button>
    );
  }

  return (
    <form
      action={async (formData: FormData) => {
        setError(null);
        startTransition(async () => {
          // 失敗しても例外を投げず、返り値の error を表示する
          const result = await createTest(formData);
          if (result.error) {
            setError(result.error);
            return;
          }
          setOpen(false);
        });
      }}
      className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-md"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-gray-900">テストを配信</p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="cursor-pointer rounded-md px-2 py-1 text-xs font-bold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          閉じる
        </button>
      </div>

      <Field label="テストタイトル">
        <Input name="title" required maxLength={120} placeholder="例: 第4回 化学実力テスト" />
      </Field>

      <Field label="制限時間" hint="分">
        <Input
          type="number"
          name="duration_minutes"
          min={1}
          max={600}
          defaultValue={60}
          required
        />
      </Field>

      <div className="space-y-1.5">
        <span className="block text-xs font-bold text-gray-600">問題 PDF</span>
        <input
          type="file"
          name="pdf"
          accept="application/pdf"
          required
          className="block w-full cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2.5 text-xs text-gray-600 transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-blue-700 hover:border-blue-500"
        />
      </div>

      {error ? (
        <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        <Upload className="pointer-events-none size-4" strokeWidth={2} />
        {pending ? "配信中…" : "配信する"}
      </Button>
    </form>
  );
}
