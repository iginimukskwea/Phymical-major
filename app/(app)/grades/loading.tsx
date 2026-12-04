import { Skeleton, SkeletonCard, SkeletonHeading } from "@/components/ui/skeleton";

export default function GradesLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <div className="space-y-3">
        <SkeletonCard lines={1} />
        <SkeletonCard lines={1} />
      </div>
    </div>
  );
}
