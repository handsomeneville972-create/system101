import Link from "next/link";
import { Hash, Search, Send } from "lucide-react";
import { NetworkButton } from "@/components/findem/network-button";
import { OctAvatar, WebGraphic } from "@/components/messages/messages-ui";
import type { ProfileRailData } from "@/lib/data/profile-rail";

export function DesktopProfileRightRail({
  groups,
  signals,
  apps,
  connections,
  people,
  networkCount,
}: ProfileRailData) {
  const networkAvatars = connections.slice(0, 3);
  const suggested = people.slice(0, 4);
  const trendingGroups = groups.slice(0, 2);
  const trendingSignals = signals.slice(0, 3);
  const fallbackApps = signals.length === 0 ? apps.slice(0, 3) : [];

  return (
    <aside className="dp-rail" aria-label="Search and trending">
      <div className="dp-rail-inner no-scrollbar">
        <div className="dp-rail-stack">
          <form action="/search" className="dp-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              name="q"
              aria-label="Search De'System"
              placeholder="Search posts, people, apps"
            />
          </form>

          <p className="dp-rail-kicker">YOUR WEB</p>

          <section className="dp-rail-card dp-rail-network">
            <WebGraphic
              size={124}
              className="pointer-events-none absolute -right-3 -top-2 opacity-25"
            />
            <div className="relative">
              <h2 className="dp-rail-card-title">Network</h2>
              <p className="dp-rail-network-sub">
                {networkCount} signal{networkCount === 1 ? "" : "s"} connected
              </p>
              {networkAvatars.length > 0 ? (
                <div className="dp-rail-network-row">
                  <div className="dp-rail-network-avatars">
                    {networkAvatars.map((person) => (
                      <Link
                        key={person.id}
                        href={`/@${person.username}`}
                        aria-label={`View ${person.name} profile`}
                        className="dp-rail-avatar-link"
                      >
                        <OctAvatar
                          src={person.avatarUrl ?? undefined}
                          name={person.name}
                          size={30}
                        />
                      </Link>
                    ))}
                  </div>
                  <p>Your network is growing.</p>
                </div>
              ) : null}
              <Link href="/network" className="dp-rail-open">
                Open Network
              </Link>
            </div>
          </section>

          <section className="dp-rail-card">
            <h2 className="dp-rail-card-title">Suggested to network</h2>
            {suggested.length === 0 ? (
              <p className="dp-rail-empty">No other members yet.</p>
            ) : (
              <ul className="dp-rail-people">
                {suggested.map((person) => (
                  <li key={person.id} className="dp-rail-person">
                    <Link
                      href={`/@${person.username}`}
                      aria-label={`View ${person.name} profile`}
                      className="shrink-0"
                    >
                      <OctAvatar
                        src={person.avatarUrl ?? undefined}
                        name={person.name}
                        size={36}
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/@${person.username}`}
                        className="dp-rail-person-name"
                      >
                        {person.name}
                      </Link>
                      <p className="dp-rail-person-handle">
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

          <section className="dp-rail-card">
            <h2 className="dp-rail-card-title">Trending in the web</h2>
            {trendingGroups.length === 0 &&
            trendingSignals.length === 0 &&
            fallbackApps.length === 0 ? (
              <p className="dp-rail-empty">Nothing trending yet.</p>
            ) : (
              <ul className="dp-rail-trending">
                {trendingGroups.map((group) => (
                  <li key={`group-${group.id}`}>
                    <Link href={`/groups/${group.slug}`} className="dp-rail-trend">
                      <Hash size={17} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="dp-rail-trend-title">{group.name}</span>
                        <span className="dp-rail-trend-sub">
                          {group.members} member{group.members === 1 ? "" : "s"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
                {trendingSignals.map((signal) => (
                  <li key={`signal-${signal.id}`}>
                    <Link href="/suggy" className="dp-rail-trend">
                      <Hash size={17} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="dp-rail-trend-title">
                          {signal.title}
                        </span>
                        <span className="dp-rail-trend-sub">
                          Signals
                          {signal.group ? ` · ${signal.group}` : ""} ·{" "}
                          {signal.votes} vote{signal.votes === 1 ? "" : "s"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
                {fallbackApps.map((app) => (
                  <li key={`app-${app.id}`}>
                    <Link
                      href={`/apps/${app.slug ?? app.id}`}
                      className="dp-rail-trend"
                    >
                      <Send size={16} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="dp-rail-trend-title">{app.title}</span>
                        <span className="dp-rail-trend-sub">
                          {app.tagline || "App"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="dp-rail-foot">
            De&apos;System · Grow your network, share what you build.
          </p>
        </div>
      </div>
    </aside>
  );
}

export default DesktopProfileRightRail;