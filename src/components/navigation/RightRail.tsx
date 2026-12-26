import Link from "next/link";
import { Search, TrendingUp, UserPlus } from "lucide-react";
import { initialsOf } from "./nav-items";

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

function AvatarCircle({ src, name }: { src?: string | null; name: string }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        draggable={false}
        className="h-9 w-9 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-white">
      {initialsOf(name)}
    </span>
  );
}

export function RightRail({
  groups,
  signals,
  apps,
  people,
}: {
  groups: RightRailGroup[];
  signals: RightRailSignal[];
  apps: RightRailApp[];
  people: RightRailPerson[];
}) {
  return (
    <aside
      aria-label="Search and trending"
      className="hidden lg:block w-[350px] shrink-0 pl-7 py-3"
    >
      <div className="sticky top-0 flex flex-col gap-4">
        <form action="/apps" className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            aria-label="Search apps"
            placeholder="Search"
            className="h-11 w-full rounded-full border border-neutral-800 bg-neutral-950 pl-11 pr-4 text-[15px] text-zinc-100 outline-none placeholder:text-neutral-500 focus:border-sky-500"
          />
        </form>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950">
          <h2 className="flex items-center gap-2 px-4 pb-1 pt-3 text-xl font-extrabold tracking-tight text-white">
            <TrendingUp size={19} aria-hidden />
            Trending
          </h2>
          {groups.length === 0 && signals.length === 0 ? (
            <p className="px-4 pb-4 pt-2 text-sm text-neutral-500">
              Nothing trending yet.
            </p>
          ) : (
            <ul className="px-1 pb-2">
              {groups.slice(0, 3).map((group) => (
                <li key={group.id}>
                  <Link
                    href={`/groups/${group.slug}`}
                    className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <span className="block text-xs text-neutral-500">
                      Group · {group.members} member{group.members === 1 ? "" : "s"}
                    </span>
                    <span className="block truncate text-[15px] font-bold text-white">
                      {group.name}
                    </span>
                  </Link>
                </li>
              ))}
              {signals.slice(0, 3).map((signal) => (
                <li key={signal.id}>
                  <Link
                    href="/suggy"
                    className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-neutral-900"
                  >
                    <span className="block text-xs text-neutral-500">
                      Suggy{signal.group ? ` · ${signal.group}` : ""} ·{" "}
                      {signal.votes} vote{signal.votes === 1 ? "" : "s"}
                    </span>
                    <span className="block truncate text-[15px] font-bold text-white">
                      {signal.title}
                    </span>
                  </Link>
                </li>
              ))}
              {signals.length === 0
                ? apps.slice(0, 3).map((app) => (
                    <li key={app.id}>
                      <Link
                        href={`/apps/${app.slug ?? app.id}`}
                        className="block rounded-xl px-3 py-2.5 transition-colors hover:bg-neutral-900"
                      >
                        <span className="block text-xs text-neutral-500">App</span>
                        <span className="block truncate text-[15px] font-bold text-white">
                          {app.title}
                        </span>
                      </Link>
                    </li>
                  ))
                : null}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-neutral-800 bg-neutral-950">
          <h2 className="flex items-center gap-2 px-4 pb-1 pt-3 text-xl font-extrabold tracking-tight text-white">
            <UserPlus size={19} aria-hidden />
            Who to follow
          </h2>
          {people.length === 0 ? (
            <p className="px-4 pb-4 pt-2 text-sm text-neutral-500">
              No suggestions yet.
            </p>
          ) : (
            <ul className="px-1 pb-2">
              {people.slice(0, 4).map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-neutral-900"
                >
                  <Link href={`/@${person.username}`} className="shrink-0">
                    <AvatarCircle src={person.avatarUrl} name={person.name} />
                  </Link>
                  <Link href={`/@${person.username}`} className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-white">
                      {person.name}
                    </span>
                    <span className="block truncate text-xs text-neutral-500">
                      @{person.username}
                    </span>
                  </Link>
                  <Link
                    href={`/messages?dm=${encodeURIComponent(person.username)}`}
                    className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-black transition hover:bg-neutral-200"
                  >
                    Message
                  </Link>
                </li>
              ))}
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
