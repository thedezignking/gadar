import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div
      className="mx-auto grid max-w-5xl gap-6 p-8"
      aria-busy="true"
      aria-label="Loading workspace"
    >
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40" />
      <Skeleton className="h-64" />
    </div>
  );
}
