import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { db } from "./supabase";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  /** 指定したユーザーIDだけに送信（未指定なら全員に送信） */
  userIds?: string[];
  /** 送信対象から除外するユーザーID（投稿者本人など） */
  excludeUserId?: string;
};

type SubscriptionRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

let vapidConfigured = false;

function ensureVapid(): boolean {
  if (vapidConfigured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@phymical-major.app";

  if (!publicKey || !privateKey) {
    console.warn("[push] VAPID keys are not configured.");
    return false;
  }

  setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export async function sendPushNotification(
  payload: PushPayload,
): Promise<{ sent: number; failed: number }> {
  if (!ensureVapid()) return { sent: 0, failed: 0 };

  try {
    let query = db()
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth");

    if (payload.userIds && payload.userIds.length > 0) {
      query = query.in("user_id", payload.userIds);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return { sent: 0, failed: 0 };
    }

    const rows = (data as SubscriptionRow[]).filter(
      (row) => !payload.excludeUserId || row.user_id !== payload.excludeUserId,
    );
    if (rows.length === 0) return { sent: 0, failed: 0 };

    const message = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url ?? "/home",
      tag: payload.tag ?? "phymical-notification",
    });

    const expiredIds: string[] = [];
    let sent = 0;
    let failed = 0;

    const results = await Promise.allSettled(
      rows.map((row) =>
        sendNotification(
          {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          },
          message,
        ),
      ),
    );

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        sent += 1;
      } else {
        failed += 1;
        const statusCode = (result.reason as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(rows[index].id);
        }
      }
    });

    if (expiredIds.length > 0) {
      await db().from("push_subscriptions").delete().in("id", expiredIds);
    }

    return { sent, failed };
  } catch (caught) {
    console.error("[push] Failed to send notifications:", caught);
    return { sent: 0, failed: 0 };
  }
}