import { Skeleton, SkeletonHeading, SkeletonList } from "@/components/ui/skeleton";

export default function NoticesLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <SkeletonList rows={5} />
    </div>
  );
}
