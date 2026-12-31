import { TablePageSkeleton } from "@/components/ui/page-skeletons";

export default function AdminSubscriptionsLoading() {
  return (
    <TablePageSkeleton
      label="Loading subscriptions…"
      title="w-48"
      subtitle="w-96"
      rows={6}
      columns={5}
    />
  );
}
