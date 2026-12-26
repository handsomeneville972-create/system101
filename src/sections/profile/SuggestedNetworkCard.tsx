"use client";

import { MessageCircle } from "lucide-react";
import { Avatar } from "./profileShared";
import { suggested, type Person } from "./profileData";

export function SuggestedNetworkCard({
  people = suggested,
  networked,
  onToggleNetwork,
  onOpenMember,
  onMessagePerson,
  className = "",
  compact = false,
}: {
  people?: Person[];
  networked: Set<string>;
  onToggleNetwork: (person: Person) => void;
  onOpenMember: (person: Person) => void;
  onMessagePerson?: (personId: string) => void;
  className?: string;
  /** Tighter rail layout: keeps handle + note readable at 308/336px. */
  compact?: boolean;
}) {
  return (
    <section
      className={`card ${compact ? "p-4" : "p-5"} ${className}`}
      aria-label="Suggested to network"
    >
      <h2 className="text-[17px] font-bold tracking-tight">
        Suggested to network
      </h2>
      <ul
        className={`flex flex-col ${compact ? "mt-3.5 gap-3.5" : "mt-4 gap-4"}`}
      >
        {people.map((person) => (
          <li
            key={person.id}
            className={`flex items-center ${compact ? "gap-2.5" : "gap-3"}`}
          >
            <button
              type="button"
              onClick={() => onOpenMember(person)}
              aria-label={`View ${person.name} profile`}
              title={`View ${person.name} profile`}
              className="shrink-0 cursor-pointer rounded-full"
            >
              <Avatar
                name={person.name}
                src={person.avatar}
                tone={person.tone}
                size={compact ? 42 : 46}
              />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onOpenMember(person)}
                className={`block max-w-full truncate text-left font-bold leading-tight hover:underline ${
                  compact ? "text-[14px]" : "text-[15px]"
                }`}
              >
                {person.name}
              </button>
              <p
                className={
                  compact
                    ? "text-[12px] leading-snug text-[var(--muted)]"
                    : "truncate text-[13px] text-[var(--muted)]"
                }
              >
                {person.handle} · {person.note}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onMessagePerson?.(person.id)}
              aria-label={`Message ${person.name}`}
              title={`Message ${person.name}`}
              className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-100 transition hover:bg-zinc-700 ${
                compact ? "h-8 w-8" : "h-9 w-9"
              }`}
            >
              <MessageCircle size={compact ? 15 : 16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={networked.has(person.id)}
              onClick={() => onToggleNetwork(person)}
              className={`shrink-0 rounded-full font-bold transition ${
                compact ? "px-3.5 py-2 text-[13px]" : "px-4 py-2 text-[13px]"
              } ${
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
    </section>
  );
}

export default SuggestedNetworkCard;
