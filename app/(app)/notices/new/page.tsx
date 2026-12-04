import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BellPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { canPostNotice, getRanking } from "@/lib/ranking";
import { PageTitle, Panel } from "@/components/ui/panel";
import { NoticeForm } from "./notice-form";

export const metadata: Metadata = { title: "お知らせを投稿" };

export default async function NewNoticePage() {
  // 認証とランキングを並列に取得する (認証待ちで直列化させない)
  const [user, ranking] = await Promise.all([requireUser(), getRanking()]);
  const entry = ranking.find((item) => item.userId === user.id) ?? null;
  if (!canPostNotice(user, entry)) redirect("/notices");

  return (
    <div className="space-y-4">
      <Link
        href="/notices"
        prefetch={true}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
      >
        <ArrowLeft className="pointer-events-none size-4" strokeWidth={2.5} />
        お知らせ一覧
      </Link>

      <PageTitle
        icon={BellPlus}
        title="お知らせを投稿"
        subtitle="全ユーザーに配信されます。"
      />

      <Panel className="px-4 py-5">
        <NoticeForm />
      </Panel>
    </div>
  );
}
