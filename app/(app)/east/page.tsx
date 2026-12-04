import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FileText, Inbox } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAllSubmissions, getAllUsers, getEastTests, getSubmissionsFor } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { CreateTest } from "./create-test";

export const metadata: Metadata = { title: "EAST" };

export default async function EastPage() {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const [tests, mySubmissions, allSubmissions, users] = await Promise.all([
    getEastTests(),
    getSubmissionsFor(user.id),
    isAdmin ? getAllSubmissions() : Promise.resolve([]),
    isAdmin ? getAllUsers() : Promise.resolve([]),
  ]);

  const submittedIds = new Set(mySubmissions.map((item) => item.test_id));
  const submittedCount = new Map<string, number>();
  for (const submission of allSubmissions) {
    submittedCount.set(
      submission.test_id,
      (submittedCount.get(submission.test_id) ?? 0) + 1,
    );
  }
  const userCount = users.filter((item) => item.role === "general").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">EAST</h1>
        <p className="mt-0.5 text-xs text-ink-faint">
          テストの配信と解答の提出を行います。
        </p>
      </div>

      {isAdmin ? <CreateTest /> : null}

      {tests.length === 0 ? (
        <EmptyState
          title="配信中のテストはありません"
          description={
            isAdmin
              ? "上のフォームから問題PDFを配信してください。"
              : "Mr.F がテストを配信するとここに表示されます。"
          }
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {tests.map((test) => (
            <li key={test.id}>
              <Link
                href={`/east/${test.id}`}
                className="flex items-center gap-3 px-1 py-4 transition-colors hover:bg-surface active:scale-[0.998]"
              >
                <FileText className="pointer-events-none size-4 shrink-0 text-ink-faint"
                  strokeWidth={1.75}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {test.title}
                  </span>
                  <span className="tabular mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-faint">
                    <span>{test.duration_minutes}分</span>
                    <span>·</span>
                    <span>{formatJst(test.published_at)}</span>
                    {isAdmin ? (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Inbox className="pointer-events-none size-3" strokeWidth={1.75} />
                          {submittedCount.get(test.id) ?? 0}/{userCount} 提出
                        </span>
                      </>
                    ) : null}
                  </span>
                </span>
                {isAdmin ? null : submittedIds.has(test.id) ? (
                  <Badge tone="neutral">提出済</Badge>
                ) : (
                  <Badge tone="accent">未提出</Badge>
                )}
                <ChevronRight className="pointer-events-none size-4 shrink-0 text-ink-faint" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
