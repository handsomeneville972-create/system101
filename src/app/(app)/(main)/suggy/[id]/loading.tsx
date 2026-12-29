import { LoadingRegion } from "@/components/ui/skeleton";
import { SignalsTimelineSkeleton } from "@/components/signals/SignalsSkeleton";

export default function SignalDetailLoading() {
  return (
    <LoadingRegion label="Loading signal...">
      <SignalsTimelineSkeleton rows={1} />
    </LoadingRegion>
  );
}
