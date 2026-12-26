"use client";

import {
  Avatar,
  WebGraphic,
  isActiveNow,
  presenceText,
  useNow,
} from "./profileShared";
import { SuggestedNetworkCard } from "./SuggestedNetworkCard";
import {
  onlineMembers,
  trending,
  type Person,
} from "./profileData";

export function ProfileRightRail({
  includeSuggested,
  networked,
  onToggleNetwork,
  onOpenMember,
  onMessagePerson,
  onOpenNetwork,
  showToast,
}: {
  /** Desktop rail shows Suggested to network (mobile stack reuses the middle card). */
  includeSuggested: boolean;
  networked: Set<string>;
  onToggleNetwork: (person: Person) => void;
  onOpenMember: (person: Person) => void;
  onMessagePerson?: (personId: string) => void;
  onOpenNetwork: () => void;
  showToast: (message: string) => void;
}) {
  const now = useNow();
  return (
    <>
      <section className="card p-5" aria-label="Your web">
        <div className="flex items-center gap-4">
          <WebGraphic size={72} />
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">Your web</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              986 networked with you. Signals you pass travel the whole web.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenNetwork}
          className="mt-4 w-full rounded-full bg-white py-2.5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          See your network
        </button>
      </section>

      {includeSuggested ? (
        <SuggestedNetworkCard
          compact
          networked={networked}
          onToggleNetwork={onToggleNetwork}
          onOpenMember={onOpenMember}
          onMessagePerson={onMessagePerson}
        />
      ) : null}

      <section className="card p-5" aria-label="Online members">
        <h2 className="text-[17px] font-bold tracking-tight">
          Online members
        </h2>
        <ul className="mt-4 flex flex-col gap-4">
          {onlineMembers.map((person) => {
            const active = isActiveNow(person.id);
            const presence = presenceText(person.id, now);
            return (
              <li
                key={person.id}
                data-presence={presence ?? "hidden"}
                title={presence ?? undefined}
                className="flex items-center gap-3"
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
                    size={42}
                    badge={active}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold leading-tight">
                    {person.name}
                  </p>
                  <p className="truncate text-[12px] text-[var(--muted)]">
                    {person.note}
                  </p>
                  <span className="sr-only">
                    {presence ? `. ${presence}` : ""}
                  </span>
                </div>
                {!active && presence ? (
                  <span className="max-w-[110px] shrink-0 truncate text-right text-[11px] font-medium text-[var(--muted)]">
                    {presence}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card p-5" aria-label="Trending in the web">
        <h2 className="text-[17px] font-bold tracking-tight">
          Trending in the web
        </h2>
        <ul className="mt-4 flex flex-col gap-3.5">
          {trending.map((item) => (
            <li key={item.tag}>
              <button
                type="button"
                onClick={() => showToast(item.tag)}
                className="text-left"
              >
                <span className="block text-[15px] font-bold leading-tight">
                  {item.tag}
                </span>
                <span className="text-[12px] font-semibold text-[var(--muted)]">
                  {item.count}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default ProfileRightRail;
