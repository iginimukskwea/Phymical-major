"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sendPushNotification } from "@/lib/push";
import { canPostNotice, getRankingEntry } from "@/lib/ranking";
import { db } from "@/lib/supabase";

async function assertPoster() {
  const user = await requireUser();
  const entry = await getRankingEntry(user.id);
  if (!canPostNotice(user, entry)) {
    throw new Error("お知らせを投稿する権限がありません。");
  }
  return user;
}

export async function createNotice(formData: FormData): Promise<void> {
  const user = await assertPoster();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const category = String(formData.get("category") ?? "連絡").trim() || "連絡";

  if (!title) throw new Error("見出しを入力してください。");

  await db().from("notices").insert({
    title,
    body,
    category,
    author_id: user.id,
    author_name: user.username,
  });

  await sendPushNotification({
    title: `【お知らせ・${category}】${title}`,
    body: body ? body.slice(0, 80) : `${user.username}さんが新しいお知らせを投稿しました`,
    url: "/notices",
    tag: "notice",
    excludeUserId: user.id,
  });

  revalidatePath("/notices");
  revalidatePath("/home");
}

export async function deleteNotice(id: string): Promise<void> {
  const user = await assertPoster();
  void user;
  await db().from("notices").delete().eq("id", id);
  revalidatePath("/notices");
  revalidatePath("/home");
}