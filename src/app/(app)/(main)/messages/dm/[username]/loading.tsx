import { ChatSkeleton } from "@/components/ui/route-skeletons";

export default function DirectMessageLoading() {
  return <ChatSkeleton label="Loading conversation…" />;
}
