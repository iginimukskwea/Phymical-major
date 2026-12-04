import { cn } from "@/lib/utils";

/** グレーの仮枠。animate-pulse で読み込み中であることを示す。 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-surface-2", className)}
    />
  );
}

/** 見出し + 説明のスケルトン。 */
export function SkeletonHeading() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-3 w-56" />
    </div>
  );
}

/** カード 1 枚分のスケルトン。 */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-4">
      <div className="mb-3 flex items-center justify-between">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-14" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-full" />
        ))}
      </div>
    </div>
  );
}

/** リスト行のスケルトン。 */
export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 py-3.5">
          <Skeleton className="h-3 w-12 shrink-0" />
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-3 w-10 shrink-0" />
        </li>
      ))}
    </ul>
  );
}

/** グリッド状のタイル (ノルマの問題番号など) のスケルトン。 */
export function SkeletonGrid({ cells = 40 }: { cells?: number }) {
  return (
    <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
      {Array.from({ length: cells }).map((_, i) => (
        <Skeleton key={i} className="h-9" />
      ))}
    </div>
  );
}
