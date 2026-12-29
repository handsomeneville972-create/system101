"use client";

import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";
import { ProfileRepostsList } from "@/components/profile/ProfileRepostsList";
import { MobileProfilePost } from "./MobileProfilePost";
import {
  MobileAppsList,
  MobileBooksList,
  MobileGroupsList,
  MobileProfileEmpty,
} from "./MobileProfileLists";

export function MobileProfileContent({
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
      <div id="mp-panel-posts" role="tabpanel" aria-labelledby="mp-tab-posts">
        {posts.length === 0 ? (
          <MobileProfileEmpty label="No posts yet." />
        ) : (
          posts.map((post) => (
            <MobileProfilePost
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
      <div id="mp-panel-reposts" role="tabpanel" aria-labelledby="mp-tab-reposts">
        <ProfileRepostsList
          reposts={reposts}
          reposterName={reposterName}
          showToast={showToast}
          variant="mobile"
        />
      </div>
    );
  }
  if (activeTab === "apps") {
    return (
      <div id="mp-panel-apps" role="tabpanel" aria-labelledby="mp-tab-apps">
        <MobileAppsList apps={apps} />
      </div>
    );
  }
  if (activeTab === "books") {
    return (
      <div id="mp-panel-books" role="tabpanel" aria-labelledby="mp-tab-books">
        <MobileBooksList books={books} />
      </div>
    );
  }
  return (
    <div id="mp-panel-groups" role="tabpanel" aria-labelledby="mp-tab-groups">
      <MobileGroupsList groups={groups} />
    </div>
  );
}
