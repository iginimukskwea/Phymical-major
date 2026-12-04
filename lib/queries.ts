import "server-only";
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

export async function getNotices(limit?: number): Promise<Notice[]> {
  let query = db()
    .from("notices")
    .select("*")
    .order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data } = await query;
  return (data ?? []) as Notice[];
}

export async function getNotice(id: string): Promise<Notice | null> {
  const { data } = await db().from("notices").select("*").eq("id", id).maybeSingle();
  return (data as Notice) ?? null;
}

export async function getSchedules(): Promise<Schedule[]> {
  const { data } = await db()
    .from("schedules")
    .select("*")
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });
  return (data ?? []) as Schedule[];
}

export async function getUpcomingSchedules(limit: number): Promise<Schedule[]> {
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
}

export async function getNormaBooks(): Promise<NormaBook[]> {
  const { data } = await db()
    .from("norma_books")
    .select("*")
    .order("sort_order", { ascending: true });
  return (data ?? []) as NormaBook[];
}

export async function getNormaRecords(userId: string): Promise<NormaRecord[]> {
  return pagedSelect<NormaRecord>((from, to) =>
    db()
      .from("norma_records")
      .select("*")
      .eq("user_id", userId)
      .order("problem_number", { ascending: true })
      .range(from, to),
  );
}

export async function getAllUsers(): Promise<User[]> {
  const { data } = await db()
    .from("users")
    .select("*")
    .order("created_at", { ascending: true });
  return (data ?? []) as User[];
}

export async function getGradesFor(userId: string, isAdmin: boolean): Promise<Grade[]> {
  let query = db().from("grades").select("*").order("exam_date", { ascending: false });
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data } = await query;
  return (data ?? []) as Grade[];
}

export async function getRecentGrades(
  userId: string,
  isAdmin: boolean,
  limit: number,
): Promise<Grade[]> {
  let query = db()
    .from("grades")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data } = await query;
  return (data ?? []) as Grade[];
}

export async function getEastTests(): Promise<EastTest[]> {
  const { data } = await db()
    .from("east_tests")
    .select("*")
    .order("published_at", { ascending: false });
  return (data ?? []) as EastTest[];
}

export async function getSubmissionsFor(userId: string): Promise<EastSubmission[]> {
  const { data } = await db()
    .from("east_submissions")
    .select("*")
    .eq("user_id", userId);
  return (data ?? []) as EastSubmission[];
}

export async function getAllSubmissions(): Promise<EastSubmission[]> {
  const { data } = await db()
    .from("east_submissions")
    .select("*")
    .order("submitted_at", { ascending: false });
  return (data ?? []) as EastSubmission[];
}

export async function getLearningContents(): Promise<LearningContent[]> {
  const { data } = await db()
    .from("learning_contents")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as LearningContent[];
}

export async function getLibraryFolders(): Promise<LibraryFolder[]> {
  const { data } = await db()
    .from("library_folders")
    .select("*")
    .order("created_at", { ascending: true });
  return (data ?? []) as LibraryFolder[];
}

export async function getLibraryFiles(): Promise<LibraryFile[]> {
  const { data } = await db()
    .from("library_files")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as LibraryFile[];
}
