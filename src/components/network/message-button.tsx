"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { startDirectConversation } from "@/lib/actions/direct-messages";

/**
 * Opens the pair's direct conversation and goes to it. The DM page supports
 * `conversationId: null` and creates the conversation lazily on first send,
 * so navigation is instant for everyone with a username.
 */
export function MessageButton({
  personId,
  username,
  name,
}: {
  personId: string;
  username: string;
  name: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    if (username) {
      router.push(`/messages/dm/${username}`);
      return;
    }
    startTransition(async () => {
      const result = await startDirectConversation(personId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.username) router.push(`/messages/dm/${result.username}`);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={pending}
        aria-label={`Message ${name}`}
        className="fm-msg-btn inline-flex items-center gap-1.5 rounded-full border border-white/[0.14] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        Message
      </button>
      {error ? (
        <p role="alert" className="text-[11px] text-zinc-300">
          {error}
        </p>
      ) : null}
    </>
  );
}
