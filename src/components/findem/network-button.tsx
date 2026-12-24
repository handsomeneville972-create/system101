"use client";

import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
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
  // Null means "use the server value"; a toggle sets the new value locally
  // immediately so the button never waits on the server round trip.
  const [changed, setChanged] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const networked = changed ?? initial;
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function onClick() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    const previous = networked;
    const next = !networked;
    setChanged(next);
    void (async () => {
      try {
        const result = await toggleNetwork(personId);
        if (result.error) {
          setChanged(previous);
          setError(result.error);
          return;
        }
        setChanged(typeof result.networked === "boolean" ? result.networked : next);
        // The Network directory groups rows server-side; refresh quietly
        // after the optimistic flip, never blocking the button.
        if (pathname === "/network") {
          startTransition(() => router.refresh());
        }
      } catch {
        setChanged(previous);
        setError("Could not update your network.");
      } finally {
        inFlight.current = false;
        setBusy(false);
      }
    })();
  }

  return (
    <span className="fm-net-wrap">
      <button
        type="button"
        className={cn("fm-net", networked && "is-on")}
        aria-pressed={networked}
        aria-label={networked ? `Networked with ${name}` : `Network with ${name}`}
        aria-busy={busy || undefined}
        onClick={onClick}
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
