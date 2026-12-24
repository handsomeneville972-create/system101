import Link from "next/link";
import { Network as NetworkIcon, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { NetworkButton } from "@/components/findem/network-button";
import { interestLabel } from "@/lib/domain";
import type { NetworkPeople } from "@/lib/data/network";

/** Real network summary + suggested people for the Home right rail. */
export async function HomeNetworkPanel({
  networkPromise,
}: {
  networkPromise: Promise<NetworkPeople>;
}) {
  const network = await networkPromise;
  const { connections, suggestions } = network;
  const faces = [...connections, ...suggestions].slice(0, 5);

  return (
    <>
      <section className="card relative overflow-hidden p-5" aria-label="Your network">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full border border-white/[0.06] opacity-60" />
        <div className="relative">
          <h2 className="text-[17px] font-bold tracking-tight text-white">Network</h2>
          <p className="mt-1 text-[13px] text-[var(--silver)]">
            <span className="font-bold text-white">{connections.length}</span>{" "}
            {connections.length === 1 ? "person" : "people"} in your web
          </p>
          {faces.length > 0 ? (
            <div className="mt-3.5 flex items-center">
              {faces.map((person, index) => (
                <span
                  key={person.id}
                  className={index > 0 ? "-ml-2.5" : ""}
                  title={person.name}
                >
                  <Avatar
                    name={person.name}
                    src={person.avatarUrl}
                    size={34}
                    href={`/${person.username}`}
                  />
                </span>
              ))}
              {suggestions.length > 0 ? (
                <span className="ml-2 text-[11.5px] text-[var(--muted)]">
                  +{suggestions.length} to discover
                </span>
              ) : null}
            </div>
          ) : (
            <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--muted)]">
              Network with members below to grow your web.
            </p>
          )}
          <Link
            href="/network"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold text-[#0a0a0c] transition hover:bg-zinc-200"
          >
            <NetworkIcon className="h-3.5 w-3.5" aria-hidden />
            Open Network
          </Link>
        </div>
      </section>

      <section className="card p-5" aria-label="Suggested to network">
        <h2 className="text-[15px] font-bold tracking-tight text-white">
          Suggested to network
        </h2>
        {suggestions.length === 0 ? (
          <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-relaxed text-[var(--muted)]">
            <Users className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Invite people to De`System and they will show up here.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {suggestions.slice(0, 5).map((person) => {
              const interest = interestLabel(person.interest);
              return (
                <li key={person.id} className="flex items-center gap-2.5">
                  <Avatar
                    name={person.name}
                    src={person.avatarUrl}
                    size={38}
                    href={`/${person.username}`}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/${person.username}`}
                      className="block truncate text-[13.5px] font-semibold leading-tight text-white hover:underline"
                    >
                      {person.name}
                    </Link>
                    <p className="truncate text-[11.5px] text-[var(--muted)]">
                      @{person.username}
                      {interest ? ` · ${interest}` : ""}
                    </p>
                  </div>
                  <NetworkButton
                    personId={person.id}
                    initial={false}
                    name={person.name}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
