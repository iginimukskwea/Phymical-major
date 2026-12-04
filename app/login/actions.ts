"use server";

import { redirect } from "next/navigation";
import { createSession } from "@/lib/auth";
import { db } from "@/lib/supabase";

export type LoginState = { error: string | null };

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "ユーザー名とパスワードを入力してください。" };
  }

  const { data, error } = await db()
    .from("users")
    .select("id, password")
    .eq("username", username)
    .maybeSingle();

  if (error) {
    return { error: "サーバーに接続できません。時間をおいて再度お試しください。" };
  }

  if (!data || data.password !== password) {
    return { error: "ユーザー名またはパスワードが正しくありません。" };
  }

  await createSession(data.id);
  redirect("/home");
}
