import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { publicFileUrl } from "@/lib/storage-url";
import { getAllUsers } from "@/lib/queries";
import { formatJst } from "@/lib/norma";
import { Panel, Pill } from "@/components/ui/panel";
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
    <div className="space-y-4">
      <Link
        href="/east"
        prefetch={true}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/25"
      >
        <ArrowLeft className="pointer-events-none size-4" strokeWidth={2.5} />
        EAST
      </Link>

      <Panel>
        <div className="flex items-start justify-between gap-3 px-4 py-4">
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-snug tracking-tight text-gray-900">
              {typedTest.title}
            </h1>
            <p className="tabular mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-gray-500">
              <span className="rounded bg-gray-100 px-1.5 py-0.5">
                {typedTest.duration_minutes}分
              </span>
              <span>配信 {formatJst(typedTest.published_at, true)}</span>
            </p>
          </div>
          {!isAdmin && user.role === "general" ? (
            mySubmission ? (
              <Pill tone="green">提出済</Pill>
            ) : (
              <Pill tone="red">未提出</Pill>
            )
          ) : null}
        </div>

        {pdfUrl ? (
          <div className="border-t border-gray-200 p-3">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              <ExternalLink className="pointer-events-none size-4" strokeWidth={2.5} />
              問題 PDF を開く
            </a>
          </div>
        ) : null}
      </Panel>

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
        <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
          閲覧専用アカウントのため、提出はできません。問題 PDF の閲覧のみ可能です。
        </p>
      ) : null}

      {isAdmin ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-sm font-semibold">回収した解答用紙</h2>
            <span className="tabular text-[11px] text-gray-500">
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
