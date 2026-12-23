"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Network } from "lucide-react";
import { toggleNetwork } from "@/lib/actions/connections";
import { cn } from "@/lib/cn";

/** Charcoal spider-web button that toggles between Network and Networked. */
export function NetworkButton({
  personId,
  initial,
  name,
}: {
  personId: string;
  initial: boolean;
  name: string;
}) {
  // Null means "use the server value"; a toggle sets the new value locally.
  const [changed, setChanged] = useState<boolean | null>(null);
  const networked = changed ?? initial;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function onClick() {
    setError(null);
    const next = !networked;
    startTransition(async () => {
      const result = await toggleNetwork(personId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setChanged(typeof result.networked === "boolean" ? result.networked : next);
      // Server-rendered lists move the member between sections.
      router.refresh();
    });
  }

  return (
    <span className="fm-net-wrap">
      <button
        type="button"
        className={cn("fm-net", networked && "is-on")}
        aria-pressed={networked}
        aria-label={networked ? `Networked with ${name}` : `Network with ${name}`}
        onClick={onClick}
        disabled={pending}
      >
        {networked ? (
          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Network className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
        )}
        {networked ? "Networked" : "Network"}
      </button>
      {error && (
        <span className="fm-net-error" role="status">
          {error}
        </span>
      )}
    </span>
  );
}
