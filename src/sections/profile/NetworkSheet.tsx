"use client";

import { X } from "lucide-react";
import { Avatar } from "./profileShared";
import { networkPeople, type Person } from "./profileData";

/** Local Networking sheet from the reference. */
export function NetworkSheet({
  networked,
  onToggleNetwork,
  onClose,
}: {
  networked: Set<string>;
  onToggleNetwork: (person: Person) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-default bg-black/70"
        onClick={onClose}
      />
      <div
        className="sheet-in relative max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-[var(--surface-2)] p-6 shadow-2xl sm:rounded-[28px]"
        role="dialog"
        aria-modal="true"
        aria-label="Networking"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold tracking-tight">Networking</h2>
          <button
            type="button"
            aria-label="Close networking"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <ul className="mt-5 flex flex-col gap-4">
          {networkPeople.map((person) => (
            <li key={person.id} className="flex items-center gap-3">
              <Avatar
                name={person.name}
                src={person.avatar}
                tone={person.tone}
                size={46}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold leading-tight">
                  {person.name}
                </p>
                <p className="truncate text-[13px] text-[var(--muted)]">
                  {person.handle} · {person.note}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={networked.has(person.id)}
                onClick={() => onToggleNetwork(person)}
                className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
                  networked.has(person.id)
                    ? "bg-[var(--surface-3)] text-[var(--silver)]"
                    : "bg-white text-zinc-950 hover:bg-zinc-200"
                }`}
              >
                {networked.has(person.id) ? "Networked" : "Network"}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default NetworkSheet;
