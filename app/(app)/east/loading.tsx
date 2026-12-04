import { Skeleton, SkeletonHeading, SkeletonList } from "@/components/ui/skeleton";

export default function EastLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <SkeletonList rows={4} />
    </div>
  );
}
