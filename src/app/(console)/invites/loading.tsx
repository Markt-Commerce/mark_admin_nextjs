import { ListPanel } from "@/components/patterns/layout";
import { Skeleton } from "@/components/ui/surface";
import { TableSkeleton } from "@/components/ui/table";

export default function Loading() {
  return (
    <ListPanel title="Admin invites" chips={<Skeleton className="h-control w-80 rounded-full" />}>
      <TableSkeleton caption="admin invites" columns={6} />
    </ListPanel>
  );
}
