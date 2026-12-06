"use server";

import { requireUser } from "@/lib/auth";
import { sendPushNotification } from "@/lib/push";
import { db } from "@/lib/supabase";

export type PushActionResult = { error: string | null };

export async function savePushSubscription(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}): Promise<PushActionResult> {
  try {
    const user = await requireUser();
    if (!input.endpoint || !input.p256dh || !input.auth) {
      return { error: "通知の購読情報が不正です。" };
    }

    const { error } = await db()
      .from("push_subscriptions")
      .upsert(
        {
          user_id: user.id,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          user_agent: (input.userAgent ?? "").slice(0, 300),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "endpoint" },
      );

    if (error) {
      return { error: `通知設定の保存に失敗しました: ${error.message}` };
    }

    return { error: null };
  } catch (caught) {
    return {
      error:
        caught instanceof Error ? caught.message : "通知設定の保存に失敗しました。",
    };
  }
}

export async function removePushSubscription(
  endpoint: string,
): Promise<PushActionResult> {
  try {
    await requireUser();
    if (!endpoint) return { error: null };

    const { error } = await db()
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint);

    if (error) {
      return { error: `通知解除に失敗しました: ${error.message}` };
    }
    return { error: null };
  } catch (caught) {
    return {
      error: caught instanceof Error ? caught.message : "通知解除に失敗しました。",
    };
  }
}

export async function sendTestPush(): Promise<PushActionResult> {
  try {
    const user = await requireUser();
    const res = await sendPushNotification({
      title: "Phymical-major テスト通知",
      body: `${user.username}さんの端末へ正常に通知が届いています！`,
      url: "/account",
      tag: "test-push",
      userIds: [user.id],
    });

    if (res.sent === 0) {
      return {
        error:
          "送信先の端末が見つかりません。一度「通知をオンにする」を押してからお試しください。",
      };
    }
    return { error: null };
  } catch (caught) {
    return {
      error:
        caught instanceof Error ? caught.message : "テスト通知の送信に失敗しました。",
    };
  }
}