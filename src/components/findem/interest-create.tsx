"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { interestLabel } from "@/lib/domain";
import { cn } from "@/lib/cn";
import { CreateGroupSheet, type CreatedGroup } from "./create-group-sheet";

/**
 * "Create a group" / "Create another group" on an interest page. On success
 * the page refreshes in place, or moves to the interest the group belongs to.
 */
export function InterestCreateTrigger({
  interest,
  label,
  variant = "primary",
}: {
  interest: string;
  label: string;
  variant?: "primary" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function handleCreated(group: CreatedGroup) {
    setOpen(false);
    setToast(`Group created in ${interestLabel(group.interest)}`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
    if (group.interest === interest) router.refresh();
    else router.push(`/findem/${group.interest}`);
  }

  return (
    <>
      <button
        type="button"
        className={cn(variant === "primary" ? "fm-cta" : "fm-ghost")}
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      <CreateGroupSheet
        open={open}
        onClose={() => setOpen(false)}
        defaultInterest={interest}
        onCreated={handleCreated}
      />
      {toast && (
        <div className="fm-toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
