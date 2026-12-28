import { LoadingRegion } from "@/components/ui/skeleton";
import { SuggyTimelineSkeleton } from "@/components/suggy/suggy-skeleton";

export default function SuggyLoading() {
  return (
    <LoadingRegion label="Loading passed signals…">
      <SuggyTimelineSkeleton />
    </LoadingRegion>
  );
}
