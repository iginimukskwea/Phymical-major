"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing, CheckCircle2, Send, X } from "lucide-react";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/app/(app)/push-actions";
import { Button } from "@/components/ui/button";
import { Panel, Pill } from "@/components/ui/panel";

type PushStatus =
  | "loading"
  | "unsupported"
  | "ios-needs-install"
  | "denied"
  | "prompt"
  | "subscribed";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(window.navigator.userAgent) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
  );
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration> {
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

async function subscribeCurrentBrowser(): Promise<
  { error: string } | { error: null }
> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return { error: "サーバー側の通知キーが未設定です。" };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      error:
        "通知が許可されませんでした。端末の「設定」→「通知」から許可してください。",
    };
  }

  const registration = await getReadyRegistration();
  let sub = await registration.pushManager.getSubscription();
  if (!sub) {
    sub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const json = sub.toJSON();
  const endpoint = json.endpoint ?? sub.endpoint;
  const p256dh = json.keys?.p256dh ?? "";
  const auth = json.keys?.auth ?? "";

  if (!endpoint || !p256dh || !auth) {
    return { error: "ブラウザから通知トークンを取得できませんでした。" };
  }

  const saved = await savePushSubscription({
    endpoint,
    p256dh,
    auth,
    userAgent: navigator.userAgent,
  });
  if (saved.error) {
    return { error: saved.error };
  }

  return { error: null };
}

export function PushNotificationCard() {
  const [status, setStatus] = useState("loading" as PushStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (typeof window === "undefined") return;

    if (isIosDevice() && !isStandaloneMode()) {
      setStatus("ios-needs-install");
      return;
    }

    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setStatus("unsupported");
      return;
    }

    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }

    try {
      const registration = await getReadyRegistration();
      const sub = await registration.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") {
        const json = sub.toJSON();
        if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
          void savePushSubscription({
            endpoint: json.endpoint,
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
            userAgent: navigator.userAgent,
          });
        }
        setStatus("subscribed");
      } else {
        setStatus("prompt");
      }
    } catch {
      setStatus("prompt");
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const handleEnable = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await subscribeCurrentBrowser();
      if (res.error) {
        setError(res.error);
        await checkStatus();
        return;
      }
      setStatus("subscribed");
      setMessage("この端末でプッシュ通知を受け取れるようになりました。");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "通知の登録に失敗しました。",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const registration = await getReadyRegistration();
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        await removePushSubscription(endpoint);
      }
      setStatus("prompt");
      setMessage("この端末のプッシュ通知をオフにしました。");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "通知の解除に失敗しました。",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await sendTestPush();
      if (res.error) {
        setError(res.error);
      } else {
        setMessage("テスト通知を送信しました。数秒以内に届きます。");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel>
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <BellRing className="size-4 text-blue-600" strokeWidth={2.2} />
          <h2 className="text-sm font-bold text-gray-900">スマホプッシュ通知</h2>
        </div>
        {status === "subscribed" ? (
          <Pill tone="green">受信オン</Pill>
        ) : status === "denied" ? (
          <Pill tone="red">ブロック中</Pill>
        ) : (
          <Pill tone="gray">未設定</Pill>
        )}
      </div>

      <div className="space-y-3 px-4 py-3.5">
        <p className="text-xs leading-relaxed text-gray-600">
          お知らせの投稿・EASTのテスト配信・成績帳簿の返却があったときに、スマホへ通知が届きます。
        </p>

        {status === "ios-needs-install" ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            <p className="font-bold">iPhone で通知を受け取る手順：</p>
            <p className="mt-1">
              Safari 下部の共有ボタン（四角に上矢印）から
              <strong>「ホーム画面に追加」</strong>
              を行い、ホーム画面のアイコンからアプリを開いてオンにしてください。
            </p>
          </div>
        ) : status === "denied" ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            通知がブロックされています。スマホの「設定」→「通知」→「Phymical-major」から通知を許可してください。
          </p>
        ) : status === "unsupported" ? (
          <p className="text-xs text-gray-500">
            お使いのブラウザはプッシュ通知に対応していません。
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {status === "subscribed" ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleTest()}
                >
                  <Send className="pointer-events-none size-3.5" strokeWidth={2.2} />
                  テスト通知を送信
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleDisable()}
                >
                  <BellOff className="pointer-events-none size-3.5" strokeWidth={2.2} />
                  通知をオフにする
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={busy || status === "loading"}
                onClick={() => void handleEnable()}
              >
                <Bell className="pointer-events-none size-3.5" strokeWidth={2.2} />
                {busy ? "設定中…" : "この端末で通知をオンにする"}
              </Button>
            )}
          </div>
        )}

        {message ? (
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="size-3.5 shrink-0" />
            {message}
          </p>
        ) : null}

        {error ? (
          <p className="text-xs font-bold text-red-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}

/**
 * 通知未設定のメンバー向けに画面上部に表示するコンパクトな案内バー
 * （すでに許可済みの場合は裏側で端末情報を自動同期して非表示になる）
 */
export function PushPromptBanner() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isIosDevice() && !isStandaloneMode()) return;
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return;
    }

    if (Notification.permission === "granted") {
      void getReadyRegistration()
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => {
          if (!sub) return;
          const json = sub.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
            void savePushSubscription({
              endpoint: json.endpoint,
              p256dh: json.keys.p256dh,
              auth: json.keys.auth,
              userAgent: navigator.userAgent,
            });
          }
        })
        .catch(() => {});
      return;
    }

    if (
      Notification.permission === "default" &&
      window.localStorage.getItem("phymical_push_banner_dismissed") !== "1"
    ) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  return (
    <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white/95 px-3.5 py-2.5 shadow-md">
      <div className="flex min-w-0 items-center gap-2">
        <BellRing className="size-4 shrink-0 text-blue-600" strokeWidth={2.2} />
        <p className="truncate text-xs font-bold text-gray-800">
          お知らせ・テスト・成績の通知を受け取る
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const res = await subscribeCurrentBrowser();
              if (!res.error) {
                setVisible(false);
              }
            } finally {
              setBusy(false);
            }
          }}
          className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "設定中…" : "オンにする"}
        </button>
        <button
          type="button"
          aria-label="閉じる"
          onClick={() => {
            window.localStorage.setItem("phymical_push_banner_dismissed", "1");
            setVisible(false);
          }}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-600"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}