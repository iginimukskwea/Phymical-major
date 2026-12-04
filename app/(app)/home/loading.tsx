import {
  Skeleton,
  SkeletonCard,
  SkeletonHeading,
} from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="読み込み中">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="space-y-4">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={3} />
        <SkeletonCard lines={3} />
        <SkeletonCard lines={2} />
      </div>
    </div>
  );
}
