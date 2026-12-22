"use client";

import { useEffect, useState, useTransition } from "react";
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
  const [networked, setNetworked] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setNetworked(initial);
  }, [initial]);

  function onClick() {
    setError(null);
    const next = !networked;
    startTransition(async () => {
      const result = await toggleNetwork(personId);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (typeof result.networked === "boolean") setNetworked(result.networked);
      else setNetworked(next);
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
