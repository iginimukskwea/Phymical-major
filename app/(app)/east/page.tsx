import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FileText, Inbox } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAllSubmissions, getAllUsers, getEastTests } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { PageTitle, Panel, Pill } from "@/components/ui/panel";
import { CreateTest } from "./create-test";

export const metadata: Metadata = { title: "EAST" };

export default async function EastPage() {
  const [user, tests, allSubmissions, users] = await Promise.all([
    requireUser(),
    getEastTests(),
    // 提出物とユーザー一覧は user を待たずに取得し、後で絞り込む
    getAllSubmissions(),
    getAllUsers(),
  ]);
  const isAdmin = user.role === "admin";
  const mine = allSubmissions.filter((item) => item.user_id === user.id);

  const submittedIds = new Set(mine.map((item) => item.test_id));
  const submittedCount = new Map<string, number>();
  for (const submission of allSubmissions) {
    submittedCount.set(
      submission.test_id,
      (submittedCount.get(submission.test_id) ?? 0) + 1,
    );
  }
  const userCount = users.filter((item) => item.role === "general").length;

  return (
    <div className="space-y-4">
      <PageTitle
        icon={FileText}
        title="EAST"
        subtitle="テストの配信と解答の提出を行います。"
        action={isAdmin ? <CreateTest /> : null}
      />

      <Panel>
        {tests.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-400">
            {isAdmin
              ? "上のフォームから問題PDFを配信してください。"
              : "Mr.F がテストを配信するとここに表示されます。"}
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {tests.map((test) => (
              <li key={test.id}>
                <Link
                  href={`/east/${test.id}`}
                  prefetch={true}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-blue-50"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <FileText
                      className="pointer-events-none size-4 text-blue-600"
                      strokeWidth={2.2}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-gray-900">
                      {test.title}
                    </span>
                    <span className="tabular mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-gray-500">
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 font-bold text-gray-600">
                        {test.duration_minutes}分
                      </span>
                      <span>{formatJst(test.published_at)}</span>
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1">
                          <Inbox className="pointer-events-none size-3" strokeWidth={2} />
                          {submittedCount.get(test.id) ?? 0}/{userCount} 提出
                        </span>
                      ) : null}
                    </span>
                  </span>
                  {isAdmin ? null : submittedIds.has(test.id) ? (
                    <Pill tone="green">提出済</Pill>
                  ) : (
                    <Pill tone="red">未提出</Pill>
                  )}
                  <ChevronRight className="pointer-events-none size-4 shrink-0 text-gray-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
