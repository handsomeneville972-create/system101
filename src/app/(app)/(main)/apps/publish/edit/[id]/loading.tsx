import { FormPageSkeleton } from "@/components/ui/page-skeletons";

export default function EditAppLoading() {
  return (
    <FormPageSkeleton
      label="Loading app editor…"
      maxWidth="max-w-6xl"
      title="w-56"
      subtitle="w-80"
      fields={5}
    />
  );
}
