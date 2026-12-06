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

  const { data: inserted } = await db()
    .from("notices")
    .insert({
      title,
      body,
      category,
      author_id: user.id,
      author_name: user.username,
    })
    .select("id")
    .maybeSingle();

  // 投稿者本人は最初から既読にする
  if (inserted?.id) {
    await db().from("notice_reads").upsert(
      {
        user_id: user.id,
        notice_id: (inserted as { id: string }).id,
        read_at: new Date().toISOString(),
      },
      { onConflict: "user_id,notice_id" },
    );
  }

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

export async function markNoticeAsRead(noticeId: string): Promise<void> {
  if (!noticeId) return;
  try {
    const user = await requireUser();
    await db().from("notice_reads").upsert(
      {
        user_id: user.id,
        notice_id: noticeId,
        read_at: new Date().toISOString(),
      },
      { onConflict: "user_id,notice_id" },
    );
    revalidatePath("/home");
    revalidatePath("/notices");
  } catch {
    // 既読記録の失敗で閲覧自体は止めない
  }
}

export async function deleteNotice(id: string): Promise<void> {
  const user = await assertPoster();
  void user;
  await db().from("notices").delete().eq("id", id);
  revalidatePath("/notices");
  revalidatePath("/home");
}