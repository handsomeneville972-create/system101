import { TablePageSkeleton } from "@/components/ui/page-skeletons";

export default function AdminAppsLoading() {
  return (
    <TablePageSkeleton
      label="Loading app review…"
      title="w-40"
      subtitle="w-96"
      rows={5}
      columns={5}
    />
  );
}
