"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { SuggyPerson, SuggySignal } from "@/lib/suggy";
import { SignalDetailView } from "./SignalDetailView";
import { useSignalsState } from "./useSignalsState";

export function SignalDetailClient({
  initialSignal,
  viewer,
  now,
}: {
  initialSignal: SuggySignal;
  viewer: SuggyPerson | null;
  now: number;
}) {
  const router = useRouter();
  const {
    signals,
    justJoined,
    joinPendingId,
    pendingVotes,
    removingId,
    replying,
    toast,
    viewerPerson,
    recordViewOnce,
    handleVote,
    handleJoin,
    handleToggleSave,
    copyLink,
    shareSignal,
    handleReply,
  } = useSignalsState({
    initialItems: [initialSignal],
    initialCursor: null,
    viewer,
    initialGroups: [],
    onRemoved: () => {
      try {
        sessionStorage.setItem(
          "sgl:flash-toast",
          "Dropped below 80%. Removed from Signals.",
        );
      } catch {
        /* the feed toast is best-effort */
      }
      router.replace("/suggy");
    },
  });

  const signal = signals[0] ?? initialSignal;

  useEffect(() => {
    recordViewOnce(initialSignal.id);
  }, [initialSignal.id, recordViewOnce]);

  function handleTag(tag: string) {
    router.push(`/suggy?tag=${encodeURIComponent(tag)}`);
  }

  return (
    <>
      <SignalDetailView
        signal={signal}
        viewer={viewerPerson}
        viewerId={viewer?.id}
        now={now}
        saved={signal.saved}
        paused={pendingVotes.has(signal.id)}
        joined={signal.group.isJoined}
        justJoined={justJoined.has(signal.group.id)}
        joinPending={joinPendingId === signal.group.id}
        replying={replying}
        removing={removingId === signal.id}
        onVote={(dir) => void handleVote(signal, dir)}
        onShare={() => void shareSignal(signal)}
        onToggleSave={() => void handleToggleSave(signal)}
        onJoin={() => void handleJoin(signal)}
        onTag={handleTag}
        onCopy={() => void copyLink(signal)}
        onReply={(body) => handleReply(signal.id, body)}
      />
      {toast ? (
        <div key={toast.id} className="sgl-toast" role="status">
          {toast.message}
        </div>
      ) : null}
    </>
  );
}
