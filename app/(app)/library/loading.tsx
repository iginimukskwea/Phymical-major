import { Skeleton, SkeletonHeading, SkeletonList } from "@/components/ui/skeleton";

export default function LibraryLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <div className="flex gap-1.5">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-28" />
      </div>
      <SkeletonList rows={4} />
    </div>
  );
}
