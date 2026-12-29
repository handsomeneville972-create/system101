"use client";

import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";
import { ProfileRepostsList } from "@/components/profile/ProfileRepostsList";
import { DesktopProfilePost } from "./DesktopProfilePost";
import {
  DesktopAppsList,
  DesktopBooksList,
  DesktopGroupsList,
  DesktopProfileEmpty,
} from "./DesktopProfileLists";

export function DesktopProfileContent({
  activeTab,
  author,
  posts,
  reposts = [],
  reposterName = "",
  apps,
  books,
  groups,
  isOwn,
  showToast,
}: {
  activeTab: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
    verified?: boolean;
    premiumBadge?: boolean;
  };
  posts: ProfilePost[];
  reposts?: ProfileRepost[];
  reposterName?: string;
  apps: AppListItem[];
  books: EbookListItem[];
  groups: ProfileGroup[];
  isOwn: boolean;
  showToast: (message: string) => void;
}) {
  if (activeTab === "posts") {
    return (
      <div id="dp-panel-posts" role="tabpanel" aria-labelledby="dp-tab-posts">
        {posts.length === 0 ? (
          isOwn ? (
            <DesktopProfileEmpty
              title="No posts yet"
              sub="Share something from the Home feed."
              ctaLabel="Go to Home"
              ctaHref="/home"
            />
          ) : (
            <DesktopProfileEmpty title="No posts yet" sub="Nothing shared yet." />
          )
        ) : (
          posts.map((post) => (
            <DesktopProfilePost
              key={post.id}
              post={post}
              author={author}
              isOwn={isOwn}
              showToast={showToast}
            />
          ))
        )}
      </div>
    );
  }

  if (activeTab === "reposts") {
    return (
      <div id="dp-panel-reposts" role="tabpanel" aria-labelledby="dp-tab-reposts">
        <ProfileRepostsList
          reposts={reposts}
          reposterName={reposterName}
          showToast={showToast}
          variant="desktop"
        />
      </div>
    );
  }

  if (activeTab === "apps") {
    return (
      <div id="dp-panel-apps" role="tabpanel" aria-labelledby="dp-tab-apps">
        {apps.length === 0 ? (
          <DesktopProfileEmpty
            title="No apps yet"
            sub={
              isOwn
                ? "Publish your first app to show it here."
                : "No published apps."
            }
            ctaLabel={isOwn ? "Upload an app" : undefined}
            ctaHref={isOwn ? "/apps/publish" : undefined}
          />
        ) : (
          <DesktopAppsList apps={apps} />
        )}
      </div>
    );
  }

  if (activeTab === "books") {
    return (
      <div id="dp-panel-books" role="tabpanel" aria-labelledby="dp-tab-books">
        {books.length === 0 ? (
          <DesktopProfileEmpty
            title="No books yet"
            sub="Published books will appear here."
            ctaLabel={isOwn ? "Open Shelf" : undefined}
            ctaHref={isOwn ? "/ebooku" : undefined}
          />
        ) : (
          <DesktopBooksList books={books} />
        )}
      </div>
    );
  }

  return (
    <div id="dp-panel-groups" role="tabpanel" aria-labelledby="dp-tab-groups">
      {groups.length === 0 ? (
        <DesktopProfileEmpty
          title="No groups yet"
          sub={
            isOwn
              ? "Join a group to see it here."
              : "No groups joined yet."
          }
          ctaLabel={isOwn ? "Open Group Chat" : undefined}
          ctaHref={isOwn ? "/groups" : undefined}
        />
      ) : (
        <DesktopGroupsList groups={groups} />
      )}
    </div>
  );
}

export default DesktopProfileContent;