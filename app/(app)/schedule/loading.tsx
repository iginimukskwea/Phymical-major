import { Skeleton, SkeletonHeading, SkeletonList } from "@/components/ui/skeleton";

export default function ScheduleLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <div className="space-y-3">
        <Skeleton className="h-3.5 w-24" />
        <SkeletonList rows={3} />
      </div>
    </div>
  );
}
