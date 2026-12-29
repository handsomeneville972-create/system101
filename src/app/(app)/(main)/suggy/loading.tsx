import { LoadingRegion } from "@/components/ui/skeleton";
import { SignalsTimelineSkeleton } from "@/components/signals/SignalsSkeleton";

export default function SuggyLoading() {
  return (
    <LoadingRegion label="Loading passed signals...">
      <SignalsTimelineSkeleton />
    </LoadingRegion>
  );
}
