import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <main
      aria-label="Loading events"
      aria-busy="true"
      className="mx-auto max-w-[1200px] space-y-8 px-5 py-10"
    >
      <Skeleton className="h-12 w-48" />
      <Skeleton className="h-72 rounded-panel" />
      <div className="grid gap-5 sm:grid-cols-2">
        <Skeleton className="h-60" />
        <Skeleton className="h-60" />
      </div>
    </main>
  );
}
