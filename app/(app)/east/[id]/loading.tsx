import { Skeleton, SkeletonHeading } from "@/components/ui/skeleton";

export default function EastTestLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <Skeleton className="h-3 w-16" />
      <div className="space-y-2">
        <Skeleton className="h-6 w-3/5" />
        <Skeleton className="h-3 w-40" />
      </div>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-36 w-full" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-36 w-full" />
      </div>
    </div>
  );
}
