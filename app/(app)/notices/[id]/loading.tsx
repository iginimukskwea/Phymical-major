import { Skeleton, SkeletonHeading, SkeletonList } from "@/components/ui/skeleton";

export default function NoticeDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <Skeleton className="h-3 w-24" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="space-y-2 border-t border-line pt-5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}
