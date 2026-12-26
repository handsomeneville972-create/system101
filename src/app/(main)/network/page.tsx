import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Network as NetworkIcon, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { NetworkButton } from "@/components/findem/network-button";
import { MessageButton } from "@/components/network/message-button";
import { interestLabel } from "@/lib/domain";
import { networkPeople, type NetworkPerson } from "@/lib/data/network";

export const instant = false;

export const metadata: Metadata = {
  title: "Network",
};

function PersonRow({
  person,
  networked,
}: {
  person: NetworkPerson;
  networked: boolean;
}) {
  const interest = interestLabel(person.interest);

  return (
    <li className="card hover-row flex flex-wrap items-center gap-3 p-4">
      <Avatar
        name={person.name}
        src={person.avatarUrl}
        size={44}
        href={`/${person.username}`}
      />
      <div className="min-w-0 grow basis-40">
        <Link
          href={`/${person.username}`}
          className="block truncate text-sm font-semibold text-white transition-colors hover:text-zinc-300"
        >
          {person.name}
        </Link>
        <p className="truncate text-xs text-zinc-500">
          @{person.username}
          {interest ? ` · ${interest}` : ""}
        </p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <NetworkButton personId={person.id} name={person.name} initial={networked} />
        <MessageButton personId={person.id} username={person.username} name={person.name} />
      </div>
    </li>
  );
}

export default async function NetworkPage() {
  const { userId, connections, suggestions } = await networkPeople();
  if (!userId) redirect("/auth/sign-in?next=/network");

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10">
      <header className="px-1">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[32px]">
          Network
        </h1>
        <p className="mt-1.5 text-sm text-[var(--silver)]">
          Your people, and the members you can still network with.
        </p>
      </header>

      <section className="mt-8" aria-labelledby="network-connections">
        <div className="flex items-center justify-between gap-3">
          <h2 id="network-connections" className="text-sm font-semibold text-white">
            Your network
          </h2>
          <span className="text-xs text-zinc-500">
            {connections.length} {connections.length === 1 ? "member" : "members"}
          </span>
        </div>

        {connections.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {connections.map((person) => (
              <PersonRow key={person.id} person={person} networked />
            ))}
          </ul>
        ) : (
          <div className="card mt-3 p-8 text-center">
            <NetworkIcon className="mx-auto h-5 w-5 text-zinc-600" aria-hidden />
            <p className="mt-3 text-sm text-zinc-400">No one yet.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Network with a member below. The link works both ways.
            </p>
          </div>
        )}
      </section>

      <section className="mt-8" aria-labelledby="network-suggestions">
        <div className="flex items-center justify-between gap-3">
          <h2 id="network-suggestions" className="text-sm font-semibold text-white">
            People to network with
          </h2>
          <Link href="/findem" className="text-xs text-zinc-400 hover:text-white">
            Find&apos;em
          </Link>
        </div>

        {suggestions.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {suggestions.map((person) => (
              <PersonRow key={person.id} person={person} networked={false} />
            ))}
          </ul>
        ) : (
          <div className="card mt-3 p-8 text-center">
            <Users className="mx-auto h-5 w-5 text-zinc-600" aria-hidden />
            <p className="mt-3 text-sm text-zinc-400">No other members yet.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Invite people to De`System and they will show up here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
