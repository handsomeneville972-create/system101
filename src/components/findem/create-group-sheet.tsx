"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { INTERESTS, interestLabel } from "@/lib/domain";
import { createGroupInline } from "@/lib/actions/groups";
import { cn } from "@/lib/cn";

export type CreatedGroup = {
  id: string;
  slug: string;
  name: string;
  interest: string;
};

export function CreateGroupSheet({
  open,
  onClose,
  defaultInterest,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaultInterest?: string;
  onCreated: (group: CreatedGroup) => void;
}) {
  const [name, setName] = useState("");
  const [interest, setInterest] = useState(defaultInterest ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setError(null);
    setInterest(defaultInterest ?? "");
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, defaultInterest]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const canSubmit = name.trim().length > 0 && interest.length > 0 && !pending;

  function submit() {
    if (!canSubmit) return;
    setError(null);
    startTransition(async () => {
      const result = await createGroupInline({ name, interest });
      if (result.ok && result.group) {
        onCreated(result.group);
        return;
      }
      setError(result.error ?? "Could not create the group.");
    });
  }

  return (
    <div
      className="fm-sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fm-sheet-title"
        className="fm-sheet"
      >
        <div className="fm-sheet-head">
          <h2 id="fm-sheet-title" className="fm-sheet-title">
            Create a group
          </h2>
          <button
            type="button"
            className="fm-icon-btn"
            onClick={onClose}
            aria-label="Close create group"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          className="fm-sheet-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="fm-label" htmlFor="fm-group-name">
            Group name
          </label>
          <input
            id="fm-group-name"
            ref={inputRef}
            className="fm-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name your group"
            maxLength={80}
            autoComplete="off"
          />

          <p className="fm-label" id="fm-interest-label">
            Interest
          </p>
          <div
            className="fm-chips"
            role="group"
            aria-labelledby="fm-interest-label"
          >
            {INTERESTS.map((item) => (
              <button
                key={item.slug}
                type="button"
                className={cn("fm-chip", interest === item.slug && "is-on")}
                aria-pressed={interest === item.slug}
                onClick={() => setInterest(item.slug)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <p className="fm-form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="fm-cta" disabled={!canSubmit}>
            {pending ? "Creating…" : "Create group"}
          </button>
          <p className="fm-sheet-note">
            {interest
              ? `Your group opens in ${interestLabel(interest)}. Invite two people to activate it.`
              : "Pick an interest for your group."}
          </p>
        </form>
      </div>
    </div>
  );
}
