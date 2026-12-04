"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createNotice } from "../actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

type State = { error: string | null; done: boolean };
const initial: State = { error: null, done: false };

export function NoticeForm() {
  const [state, action, pending] = useActionState(postNotice, initial);
  const router = useRouter();

  // 送信後の遷移先をあらかじめ温めておく (遷移時の待ちをなくす)
  useEffect(() => {
    router.prefetch("/notices");
  }, [router]);

  useEffect(() => {
    if (state.done) router.push("/notices");
  }, [state.done, router]);

  return (
    <form action={action} className="space-y-5">
      <Field label="見出し">
        <Input name="title" placeholder="お知らせのタイトル" required maxLength={120} />
      </Field>

      <Field label="カテゴリ">
        <Select name="category" defaultValue="連絡">
          {["連絡", "重要", "課題", "テスト", "その他"].map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="本文" hint="任意">
        <Textarea name="body" placeholder="詳細を入力" rows={8} maxLength={4000} />
      </Field>

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-accent/40 bg-accent/10 px-3 py-2.5 text-xs font-medium text-accent"
        >
          {state.error}
        </p>
      ) : null}

      <div className="flex gap-2 pt-1">
        <Button
          type="submit"
          variant="primary"
          size="md"
          className="flex-1"
          disabled={pending}
        >
          {pending ? "投稿中…" : "投稿する"}
        </Button>
        <Link
          href="/notices"
          prefetch={true}
          className="inline-flex h-11 items-center justify-center rounded-md border border-line-strong bg-surface-2 px-5 text-sm font-medium text-ink transition-colors hover:border-gray-400"
        >
          キャンセル
        </Link>
      </div>
    </form>
  );
}

async function postNotice(_prev: State, formData: FormData): Promise<State> {
  try {
    await createNotice(formData);
    return { error: null, done: true };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "投稿に失敗しました。",
      done: false,
    };
  }
}
