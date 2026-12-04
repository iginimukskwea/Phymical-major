import { Skeleton, SkeletonHeading } from "@/components/ui/skeleton";

export default function LearningLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="aspect-video w-full" />
      </div>
    </div>
  );
}
