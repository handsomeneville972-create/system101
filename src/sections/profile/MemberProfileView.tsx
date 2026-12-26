"use client";

import { ArrowLeft, MessageCircle } from "lucide-react";
import { LinkifiedText } from "@/components/ui/linkified-text";
import ProfileBanner from "./ProfileBanner";
import { PostCard } from "./PostCard";
import {
  Avatar,
  ProfileTabs,
  type ProfileTab,
} from "./profileShared";
import type {
  MemberProfile,
  Person,
  ProfilePersonDetail,
} from "./profileData";

/** Viewing another member's profile (same banner/avatar language as own). */
export function MemberProfileView({
  member,
  profile,
  networked,
  tab,
  onTabChange,
  onToggleNetwork,
  onMessagePerson,
  onBack,
  showToast,
  onOpenProfile,
}: {
  member: Person;
  profile: MemberProfile;
  networked: boolean;
  tab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  onToggleNetwork: (person: Person) => void;
  onMessagePerson?: (personId: string) => void;
  onBack: () => void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: ProfilePersonDetail) => void;
}) {
  return (
    <>
      <div className="mb-3 px-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-4 text-[13px] font-bold transition hover:bg-zinc-700"
        >
          <ArrowLeft size={15} aria-hidden="true" /> Back to your profile
        </button>
      </div>
      <section className="relative" aria-label={`${member.name} profile`}>
        <ProfileBanner />
        <div className="relative z-10 px-2 pb-2 sm:px-4">
          <div className="-mt-12 flex items-end gap-3 sm:-mt-14">
            <Avatar
              name={member.name}
              src={member.avatar}
              tone={member.tone}
              size={104}
            />
            <div className="ml-auto flex items-center gap-2 pb-1">
              <button
                type="button"
                onClick={() => onMessagePerson?.(member.id)}
                aria-label={`Message ${member.name}`}
                title={`Message ${member.name}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-3)] transition hover:bg-zinc-700"
              >
                <MessageCircle size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={networked}
                onClick={() => onToggleNetwork(member)}
                className={`rounded-full px-6 py-3 text-[15px] font-bold transition ${
                  networked
                    ? "bg-[var(--surface-3)] text-[var(--silver)]"
                    : "bg-white text-zinc-950 hover:bg-zinc-200"
                }`}
              >
                {networked ? "Networked" : "Network"}
              </button>
            </div>
          </div>
          <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-[38px]">
            {member.name}
          </h1>
          <p className="mt-1 text-[15px] text-[var(--muted)]">
            {member.handle}
          </p>
          <p className="mt-2 inline-flex rounded-full bg-[var(--surface-3)] px-3 py-1 text-[13px] font-semibold">
            {profile.category}
          </p>
          <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
            <LinkifiedText text={profile.bio} />
          </p>
          <div
            className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-y border-[var(--line)] py-4"
            aria-label="Profile stats"
          >
            <span className="text-[15px] font-bold">
              Networking{" "}
              <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                {profile.networking}
              </span>
            </span>
            <span className="text-[15px] font-bold">
              Networked{" "}
              <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                {profile.networked}
              </span>
            </span>
          </div>
        </div>
      </section>

      <ProfileTabs
        tab={tab}
        onTabChange={onTabChange}
        postsCount={profile.postsCount}
      />

      {tab === "posts" ? (
        <div
          id="profile-panel-posts"
          role="tabpanel"
          aria-labelledby="profile-tab-posts"
          className="mt-5 flex flex-col gap-5"
        >
          {profile.posts.map((post, index) => (
            <PostCard
              key={`${member.id}-${index}`}
              showToast={showToast}
              onOpenProfile={onOpenProfile}
              post={{
                id: `${member.id}-${index}`,
                name: member.name,
                handle: member.handle,
                avatar: member.avatar,
                tone: member.tone,
                ...post,
              }}
            />
          ))}
        </div>
      ) : null}

      {tab === "apps" ? (
        <p
          id="profile-panel-apps"
          role="tabpanel"
          aria-labelledby="profile-tab-apps"
          className="py-8 text-center text-[14px] text-[var(--silver)]"
        >
          Apps by {member.name} live on the community shelf.
        </p>
      ) : null}

      {tab === "books" ? (
        <p
          id="profile-panel-books"
          role="tabpanel"
          aria-labelledby="profile-tab-books"
          className="py-8 text-center text-[14px] text-[var(--silver)]"
        >
          Books by {member.name} live on Ebooku.
        </p>
      ) : null}
    </>
  );
}

export default MemberProfileView;
