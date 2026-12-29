import Link from "next/link";
import { Hash, Search, Send } from "lucide-react";
import { NetworkButton } from "@/components/findem/network-button";
import { OctAvatar, WebGraphic } from "@/components/messages/messages-ui";

export type RightRailGroup = {
  id: string;
  name: string;
  slug: string;
  members: number;
};

export type RightRailSignal = {
  id: string;
  title: string;
  group: string;
  votes: number;
};

export type RightRailApp = {
  id: string;
  title: string;
  tagline: string | null;
  slug: string | null;
};

export type RightRailPerson = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

export function RightRail({
  groups,
  signals,
  apps,
  connections,
  people,
}: {
  groups: RightRailGroup[];
  signals: RightRailSignal[];
  apps: RightRailApp[];
  connections: RightRailPerson[];
  people: RightRailPerson[];
}) {
  const networkAvatars = [...connections, ...people].slice(0, 4);

  return (
    <aside
      aria-label="Search and trending"
      className="hidden lg:block w-[350px] shrink-0 pl-7 py-3"
    >
      <div className="sticky top-0 flex flex-col gap-4">
        <form action="/search" className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            aria-label="Search De'System"
            placeholder="Search posts, people, apps"
            className="h-11 w-full rounded-full border border-neutral-800 bg-neutral-950 pl-11 pr-4 text-[15px] text-zinc-100 outline-none placeholder:text-neutral-500 focus:border-sky-500"
          />
        </form>

        <div className="flex items-center justify-between px-1">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
            Your web
          </h2>
        </div>

        <section className="relative overflow-hidden rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-4">
          <WebGraphic
            size={116}
            className="pointer-events-none absolute -right-4 -top-4 opacity-25"
          />
          <div className="relative">
            <h3 className="text-[17px] font-bold tracking-tight text-white">
              Network
            </h3>
            <p className="mt-1 text-[13px] text-zinc-400">
              {connections.length} signal{connections.length === 1 ? "" : "s"}{" "}
              connected
            </p>
            {networkAvatars.length > 0 ? (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex -space-x-2">
                  {networkAvatars.map((person) => (
                    <Link
                      key={person.id}
                      href={`/@${person.username}`}
                      aria-label={`View ${person.name} profile`}
                      className="rounded-full ring-2 ring-[#0a0a0a]"
                    >
                      <OctAvatar
                        src={person.avatarUrl ?? undefined}
                        name={person.name}
                        size={30}
                      />
                    </Link>
                  ))}
                </div>
                <p className="min-w-0 text-[12px] leading-snug text-zinc-500">
                  {connections.length > 0
                    ? "Your network is growing."
                    : "Find people to grow your web."}
                </p>
              </div>
            ) : null}
            <Link
              href="/network"
              className="btn-pill mt-3 inline-flex items-center justify-center bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200"
            >
              Open Network
            </Link>
          </div>
        </section>

        <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-4">
          <h3 className="text-[17px] font-bold tracking-tight text-white">
            Suggested to network
          </h3>
          {people.length === 0 ? (
            <p className="mt-2 text-[13px] text-zinc-500">
              No other members yet.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {people.slice(0, 4).map((person) => (
                <li key={person.id} className="flex items-center gap-2.5">
                  <Link
                    href={`/@${person.username}`}
                    aria-label={`View ${person.name} profile`}
                    className="shrink-0 rounded-full"
                  >
                    <OctAvatar
                      src={person.avatarUrl ?? undefined}
                      name={person.name}
                      size={34}
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/@${person.username}`}
                      className="block truncate text-[13px] font-bold leading-tight text-white hover:underline"
                    >
                      {person.name}
                    </Link>
                    <p className="truncate text-[12px] leading-snug text-zinc-500">
                      @{person.username}
                    </p>
                  </div>
                  <NetworkButton
                    personId={person.id}
                    initial={false}
                    name={person.name}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-4">
          <h3 className="text-[17px] font-bold tracking-tight text-white">
            Trending in the web
          </h3>
          {groups.length === 0 && signals.length === 0 && apps.length === 0 ? (
            <p className="mt-2 text-[13px] text-zinc-500">
              Nothing trending yet.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {groups.slice(0, 2).map((group) => (
                <li key={group.id}>
                  <Link
                    href={`/groups/${group.slug}`}
                    className="flex items-start gap-2.5"
                  >
                    <Hash size={16} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold text-white hover:underline">
                        {group.name}
                      </span>
                      <span className="block text-[12px] text-zinc-500">
                        {group.members} member{group.members === 1 ? "" : "s"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
              {signals.slice(0, 3).map((signal) => (
                <li key={signal.id}>
                  <Link href="/suggy" className="flex items-start gap-2.5">
                    <Hash size={16} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold text-white hover:underline">
                        {signal.title}
                      </span>
                      <span className="block text-[12px] text-zinc-500">
                        Signals{signal.group ? ` · ${signal.group}` : ""} ·{" "}
                        {signal.votes} vote{signal.votes === 1 ? "" : "s"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
              {signals.length === 0
                ? apps.slice(0, 3).map((app) => (
                    <li key={app.id}>
                      <Link
                        href={`/apps/${app.slug ?? app.id}`}
                        className="flex items-start gap-2.5"
                      >
                        <Send size={15} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-bold text-white hover:underline">
                            {app.title}
                          </span>
                          <span className="block truncate text-[12px] text-zinc-500">
                            {app.tagline || "App"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))
                : null}
            </ul>
          )}
        </section>

        <p className="px-3 text-xs leading-relaxed text-neutral-600">
          De&apos;System · Grow your network, share what you build.
        </p>
      </div>
    </aside>
  );
}
