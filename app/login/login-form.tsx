"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

const initial: LoginState = { error: null };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-5">
      <Field label="ユーザー名">
        <Input
          name="username"
          autoComplete="username"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="例: IR"
          required
          autoFocus
        />
      </Field>

      <Field label="パスワード">
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="パスワード"
          required
        />
      </Field>

      {state.error ? (
        <p
          role="alert"
          className="rounded-md border border-accent/40 bg-accent/10 px-3 py-2.5 text-xs font-medium text-red-400"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="md"
        className="w-full"
        disabled={pending}
      >
        {pending ? "サインイン中…" : "サインイン"}
      </Button>
    </form>
  );
}
