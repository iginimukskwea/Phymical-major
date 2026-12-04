import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="読み込み中">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-24 bg-white/30" />
          <Skeleton className="h-5 w-28 bg-white/30" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full bg-white/30" />
      </div>

      {[2, 3, 3, 2].map((lines, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md"
        >
          <div className="flex items-center gap-2.5 border-b border-gray-200 px-4 py-3">
            <Skeleton className="size-8 rounded-lg bg-blue-100" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-9 rounded-full bg-blue-100" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
          <div className="space-y-2 px-4 py-4">
            {Array.from({ length: lines }).map((_, j) => (
              <Skeleton key={j} className="h-3.5 w-full" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
