import { ListPanel } from "@/components/patterns/layout";
import { Skeleton } from "@/components/ui/surface";
import { TableSkeleton } from "@/components/ui/table";

export default function Loading() {
  return (
    <ListPanel
      title="Delivery users"
      chips={<Skeleton className="h-control w-80 rounded-full" />}
      search={<Skeleton className="h-control w-72" />}
    >
      <TableSkeleton caption="delivery users" columns={6} />
    </ListPanel>
  );
}
