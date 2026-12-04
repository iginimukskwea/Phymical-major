import {
  Skeleton,
  SkeletonGrid,
  SkeletonHeading,
} from "@/components/ui/skeleton";

export default function NormaLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="読み込み中">
      <SkeletonHeading />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-[4.5rem] w-full" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <SkeletonGrid cells={40} />
      </div>
    </div>
  );
}
