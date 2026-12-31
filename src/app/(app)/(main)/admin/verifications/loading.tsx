import { TablePageSkeleton } from "@/components/ui/page-skeletons";

export default function AdminVerificationsLoading() {
  return (
    <TablePageSkeleton
      label="Loading verifications…"
      title="w-56"
      subtitle="w-96"
      rows={6}
      columns={4}
    />
  );
}
