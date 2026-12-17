import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading event"
      className="mx-auto grid max-w-[1080px] gap-10 px-6 py-24 md:grid-cols-[40%_1fr]"
    >
      <Skeleton className="aspect-square rounded-panel" />
      <div className="space-y-6">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-24" />
        <Skeleton className="h-32" />
        <Skeleton className="h-56 rounded-panel" />
      </div>
    </main>
  );
}
