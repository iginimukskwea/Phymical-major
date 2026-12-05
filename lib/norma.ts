export const NORMA_START_DATE = "2026-12-01";
export const NORMA_BASE = 28;
export const NORMA_DAILY_STEP = 5;

export function jstDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(date);
}

function dayDiff(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/**
 * ノルマ = 28 + (2026/12/1 からの経過日数 × 5)
 * 基準日より前は base 値 (28) を返す。
 */
export function normaQuota(now: Date = new Date()): number {
  const elapsed = Math.max(0, dayDiff(NORMA_START_DATE, jstDateString(now)));
  return NORMA_BASE + elapsed * NORMA_DAILY_STEP;
}

export function normaProgress(total: number, quota: number): number {
  if (quota <= 0) return 0;
  return Math.round((total / quota) * 100);
}

export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function isToday(date: string): boolean {
  return date === jstDateString();
}

/**
 * 日付として解釈できない値は null を返す。
 * Intl.DateTimeFormat.format() は不正な Date で RangeError を投げるため、
 * DB 由来の値が想定外でもサーバーコンポーネントを落とさないようにする。
 */
function toValidDate(value: string | Date | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatJst(
  iso: string | Date | null | undefined,
  withTime = false,
): string {
  const date = toValidDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatJstShort(iso: string | Date | null | undefined): string {
  const date = toValidDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
  }).format(date);
}

export function formatTime(value: string | null): string {
  if (!value) return "";
  return value.slice(0, 5);
}

export function formatScheduleDate(date: string): string {
  const d = toValidDate(`${date}T00:00:00+09:00`);
  if (!d) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(d);
}
