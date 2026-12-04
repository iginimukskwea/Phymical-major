import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { publicFileUrl } from "@/lib/storage-url";
import { getAllUsers } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Badge } from "@/components/ui/primitives";
import type { EastTest, EastSubmission } from "@/lib/types";
import { ExamTimer } from "./exam-timer";
import { SubmitForm } from "./submit-form";
import { SubmissionList } from "./submission-list";

export const metadata: Metadata = { title: "テスト" };

export default async function EastTestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // 認証・テスト・提出物・ユーザーをすべて並列に取得する
  const [user, testResult, submissionsResult, users] = await Promise.all([
    requireUser(),
    db().from("east_tests").select("*").eq("id", id).maybeSingle(),
    db()
      .from("east_submissions")
      .select("*")
      .eq("test_id", id)
      .order("submitted_at", { ascending: false }),
    getAllUsers(),
  ]);

  const test = testResult.data;
  if (!test) notFound();
  const typedTest = test as EastTest;

  const isAdmin = user.role === "admin";
  const allSubmissions = (submissionsResult.data ?? []) as EastSubmission[];
  const mine = allSubmissions.find((item) => item.user_id === user.id) ?? null;

  const mySubmission = mine;
  const generalUsers = users.filter((item) => item.role === "general");
  const pdfUrl = publicFileUrl(typedTest.pdf_path);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/east"
          className="-ml-1 mb-3 inline-flex h-10 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          EAST
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold leading-snug tracking-tight">
              {typedTest.title}
            </h1>
            <p className="tabular mt-1 text-[11px] text-ink-faint">
              {typedTest.duration_minutes}分 · 配信 {formatJst(typedTest.published_at, true)}
            </p>
          </div>
          {!isAdmin && user.role === "general" ? (
            mySubmission ? (
              <Badge tone="neutral">提出済</Badge>
            ) : (
              <Badge tone="accent">未提出</Badge>
            )
          ) : null}
        </div>
      </div>

      {pdfUrl ? (
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-line-strong bg-surface-2 px-5 text-sm font-medium text-ink transition-colors hover:border-gray-400 hover:bg-surface-2"
        >
          <ExternalLink className="size-4" strokeWidth={1.75} />
          問題 PDF を開く
        </a>
      ) : null}

      {!isAdmin && user.role === "general" ? (
        <ExamTimer
          testId={typedTest.id}
          durationMinutes={typedTest.duration_minutes}
          alreadySubmitted={Boolean(mySubmission)}
        />
      ) : null}

      {!isAdmin && user.role === "general" ? (
        <SubmitForm
          testId={typedTest.id}
          submission={mySubmission}
          pdfUrl={pdfUrl}
        />
      ) : null}

      {user.role === "guest" ? (
        <p className="rounded-md border border-line bg-surface px-3 py-2.5 text-xs text-ink-faint">
          閲覧専用アカウントのため、提出はできません。問題 PDF の閲覧のみ可能です。
        </p>
      ) : null}

      {isAdmin ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-sm font-semibold">回収した解答用紙</h2>
            <span className="tabular text-[11px] text-ink-faint">
              {allSubmissions.length}/{generalUsers.length} 名
            </span>
          </div>
          <SubmissionList
            submissions={allSubmissions}
            userNames={Object.fromEntries(generalUsers.map((item) => [item.id, item.username]))}
            pendingNames={generalUsers
              .filter((item) => !allSubmissions.some((submission) => submission.user_id === item.id))
              .map((item) => item.username)}
          />
        </section>
      ) : null}
    </div>
  );
}
