import "server-only";
import { cache } from "react";
import { db, pagedSelect } from "./supabase";
import type {
  EastSubmission,
  EastTest,
  Grade,
  LibraryFile,
  LibraryFolder,
  LearningContent,
  NormaBook,
  NormaRecord,
  Notice,
  Schedule,
  User,
} from "./types";

/**
 * React の cache() でラップしているため、1 リクエスト内で layout と page が
 * 同じクエリを呼んでも Supabase へは 1 回しか飛ばない。
 * (Supabase 1 回あたり約 100〜250ms の節約になる)
 */

export const getNotices = cache(async (limit?: number): Promise<Notice[]> => {
  let query = db()
    .from("notices")
    .select("*")
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data } = await query;
  return (data ?? []) as Notice[];
});

export const getNotice = cache(async (id: string): Promise<Notice | null> => {
  const { data } = await db().from("notices").select("*").eq("id", id).maybeSingle();
  return (data as Notice) ?? null;
});

export const getSchedules = cache(async (): Promise<Schedule[]> => {
  const { data } = await db()
    .from("schedules")
    .select("*")
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });
  return (data ?? []) as Schedule[];
});

export const getUpcomingSchedules = cache(async (limit: number): Promise<Schedule[]> => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(
    new Date(),
  );
  const { data } = await db()
    .from("schedules")
    .select("*")
    .gte("date", today)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true })
    .limit(limit);
  return (data ?? []) as Schedule[];
});

export const getNormaBooks = cache(async (): Promise<NormaBook[]> => {
  const { data } = await db()
    .from("norma_books")
    .select("*")
    .order("sort_order", { ascending: true });
  return (data ?? []) as NormaBook[];
});

export const getNormaRecords = cache(async (userId: string): Promise<NormaRecord[]> => {
  return pagedSelect<NormaRecord>((from, to) =>
    db()
      .from("norma_records")
      .select("*")
      .eq("user_id", userId)
      .order("problem_number", { ascending: true })
      .range(from, to),
  );
});

export const getAllUsers = cache(async (): Promise<User[]> => {
  const { data } = await db()
    .from("users")
    .select("*")
    .order("created_at", { ascending: true });
  return (data ?? []) as User[];
});

export const getGradesFor = cache(async (userId: string, isAdmin: boolean): Promise<Grade[]> => {
  let query = db().from("grades").select("*").order("exam_date", { ascending: false });
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data } = await query;
  return (data ?? []) as Grade[];
});

export const getRecentGrades = cache(async (
  userId: string,
  isAdmin: boolean,
  limit: number,
): Promise<Grade[]> => {
  let query = db()
    .from("grades")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data } = await query;
  return (data ?? []) as Grade[];
});

export const getEastTests = cache(async (): Promise<EastTest[]> => {
  const { data } = await db()
    .from("east_tests")
    .select("*")
    .order("published_at", { ascending: false });
  return (data ?? []) as EastTest[];
});

export const getSubmissionsFor = cache(async (userId: string): Promise<EastSubmission[]> => {
  const { data } = await db()
    .from("east_submissions")
    .select("*")
    .eq("user_id", userId);
  return (data ?? []) as EastSubmission[];
});

export const getAllSubmissions = cache(async (): Promise<EastSubmission[]> => {
  const { data } = await db()
    .from("east_submissions")
    .select("*")
    .order("submitted_at", { ascending: false });
  return (data ?? []) as EastSubmission[];
});

export const getLearningContents = cache(async (): Promise<LearningContent[]> => {
  const { data } = await db()
    .from("learning_contents")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as LearningContent[];
});

export const getLibraryFolders = cache(async (): Promise<LibraryFolder[]> => {
  const { data } = await db()
    .from("library_folders")
    .select("*")
    .order("created_at", { ascending: true });
  return (data ?? []) as LibraryFolder[];
});

export const getLibraryFiles = cache(async (): Promise<LibraryFile[]> => {
  const { data } = await db()
    .from("library_files")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as LibraryFile[];
});

export const getReadNoticeIds = cache(async (userId: string): Promise<Set<string>> => {
  const { data, error } = await db()
    .from("notice_reads")
    .select("notice_id")
    .eq("user_id", userId);
  if (error || !data) return new Set();
  return new Set(
    (data as { notice_id: string }[]).map((row) => row.notice_id),
  );
});
