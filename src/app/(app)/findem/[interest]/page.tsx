import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { INTERESTS } from "@/lib/domain";
import { interestDetail } from "@/lib/data/findem";
import {
  groupActivityLabel,
  groupCountLabel,
  interestStatus,
  isThisWeek,
  memberCountLabel,
} from "@/lib/findem-labels";
import { pageMetadata } from "@/lib/seo";
import { Avatar } from "@/components/ui/avatar";
import { InterestGlyph } from "@/components/findem/interest-glyph";
import { HoneycombFade, SpiderWeb } from "@/components/findem/motifs";
import { NetworkButton } from "@/components/findem/network-button";
import { InterestCreateTrigger } from "@/components/findem/interest-create";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ interest: string }>;
}): Promise<Metadata> {
  const { interest } = await params;
  const meta = INTERESTS.find((item) => item.slug === interest);
  if (!meta) return {};

  return pageMetadata({
    title: `${meta.label} groups`,
    description: `${meta.blurb} Join a member-run ${meta.label} room, request entry with a reason, and vote on what the room does next. 80% yes in 48 hours.`,
    path: `/findem/${meta.slug}`,
  });
}

export default async function InterestPage({
  params,
}: {
  params: Promise<{ interest: string }>;
}) {
  // Activity labels read the clock, so render per request, never at build time.
  await connection();

  const { interest } = await params;
  const meta = INTERESTS.find((item) => item.slug === interest);
  if (!meta) notFound();

  const { summary, networked, signedIn, currentUserId } = await interestDetail(interest);
  const hasGroups = summary.groupCount > 0;
  const status = interestStatus(summary.groupCount, summary.lastActiveAt);
  const live = isThisWeek(summary.lastActiveAt);

  return (
    <div className="fm-page">
      <Link href="/findem" className="fm-back">
        <ArrowLeft className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        Find&apos;em
      </Link>

      <header className="fm-hero">
        <HoneycombFade className="fm-hero-fade" />
        <InterestGlyph slug={interest} size="xl" />
        <div className="fm-hero-main">
          <h1 className="fm-title">{meta.label}</h1>
          <p className="fm-tagline">{meta.blurb}</p>
          <p className="fm-status">
            {live && <span className="fm-dot" aria-hidden="true" />}
            {status}
          </p>
        </div>
      </header>

      {hasGroups ? (
        <>
          <section className="fm-section" aria-labelledby="fm-groups-title">
            <div className="fm-section-head">
              <h2 id="fm-groups-title" className="fm-section-title">
                Groups
              </h2>
              <span className="fm-count">{groupCountLabel(summary.groupCount)}</span>
            </div>
            <div className="fm-group-list">
              {summary.groups.map((group) => {
                const activity = groupActivityLabel(group.lastActiveAt);
                return (
                  <article key={group.id} className="fm-group-card">
                    <Avatar name={group.name} size="md" />
                    <div className="fm-group-main">
                      <h3 className="fm-name">{group.name}</h3>
                      {group.members.length > 0 && (
                        <div className="fm-stack" aria-hidden="true">
                          {group.members.slice(0, 4).map((person) => (
                            <Avatar
                              key={person.id}
                              name={person.name}
                              src={person.avatarUrl}
                              size="xs"
                              className="fm-stack-avatar"
                            />
                          ))}
                        </div>
                      )}
                      <p className="fm-status">
                        {memberCountLabel(group.memberCount)}
                        {activity ? ` · ${activity}` : ""}
                      </p>
                    </div>
                    <Link href={`/groups/${group.slug}`} className="fm-enter-link">
                      Enter
                      <ChevronRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>

          {summary.people.length > 0 && (
            <section className="fm-section" aria-labelledby="fm-people-title">
              <h2 id="fm-people-title" className="fm-section-title">
                People here
              </h2>
              <div className="fm-people">
                {summary.people.map((person) => {
                  const isSelf = person.id === currentUserId;
                  return (
                    <div key={person.id} className="fm-person">
                      <Avatar
                        name={person.name}
                        src={person.avatarUrl}
                        size="md"
                        href={person.username ? `/@${person.username}` : undefined}
                      />
                      <div className="fm-person-main">
                        <p className="fm-person-name">{person.name}</p>
                        {person.username && (
                          <p className="fm-person-handle">@{person.username}</p>
                        )}
                      </div>
                      {!isSelf &&
                        (signedIn ? (
                          <NetworkButton
                            personId={person.id}
                            name={person.name}
                            initial={networked.includes(person.id)}
                          />
                        ) : (
                          <Link
                            href={`/auth/sign-in?next=/findem/${interest}`}
                            className="fm-net"
                          >
                            Network
                          </Link>
                        ))}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="fm-bottom-actions">
            <InterestCreateTrigger
              interest={interest}
              label="Create another group"
              variant="ghost"
            />
          </div>
        </>
      ) : (
        <section className="fm-empty">
          <SpiderWeb className="fm-empty-web" />
          <h2 className="fm-empty-title">No groups yet</h2>
          <p className="fm-empty-copy">
            Be the first founder in {meta.label}. Create the group and your people will find you.
          </p>
          <InterestCreateTrigger interest={interest} label="Create a group" />
        </section>
      )}
    </div>
  );
}
