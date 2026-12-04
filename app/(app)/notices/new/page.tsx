import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canPostNotice, getRanking } from "@/lib/ranking";
import { NoticeForm } from "./notice-form";

export const metadata: Metadata = { title: "お知らせを投稿" };

export default async function NewNoticePage() {
  // 認証とランキングを並列に取得する (認証待ちで直列化させない)
  const [user, ranking] = await Promise.all([requireUser(), getRanking()]);
  const entry = ranking.find((item) => item.userId === user.id) ?? null;
  if (!canPostNotice(user, entry)) redirect("/notices");

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/notices"
          className="-ml-1 mb-3 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          お知らせ一覧
        </Link>
        <h1 className="text-lg font-semibold tracking-tight">お知らせを投稿</h1>
        <p className="mt-0.5 text-xs text-ink-faint">
          全ユーザーに配信されます。
        </p>
      </div>

      <NoticeForm />
    </div>
  );
}
