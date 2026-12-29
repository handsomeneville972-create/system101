"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Flag,
  MessageCircle,
  Plus,
  Send,
} from "lucide-react";
import { toggleNetwork } from "@/lib/actions/connections";
import { startDirectConversation } from "@/lib/actions/direct-messages";
import type { PublicProfile } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";
import { profilePath, shareUrl } from "@/lib/urls";
import {
  MobileNetworkSheet,
  MobileProfileHeader,
  MobileProfileOctButton,
  MobileProfileTabs,
  MobileProfileToast,
  shareProfileLink,
  type MobileProfileTabItem,
} from "./MobileProfileShared";
import { MobileProfileContent } from "./MobileProfileContent";

export function MobileVisitorProfile({
  profile,
  posts,
  reposts = [],
  networkConnections,
  networkingPeople,
  networkCount: initialNetworkCount,
  networkingCount,
  networked: initialNetworked,
}: {
  profile: PublicProfile;
  posts: ProfilePost[];
  reposts?: ProfileRepost[];
  networkConnections: NetworkPerson[];
  networkingPeople: NetworkPerson[];
  networkCount: number;
  networkingCount: number;
  networked: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState("posts");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheet, setSheet] = useState<"network" | "networking" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [networked, setNetworked] = useState(initialNetworked);
  const [networkCount, setNetworkCount] = useState(initialNetworkCount);
  const [networkBusy, setNetworkBusy] = useState(false);
  const [messageBusy, setMessageBusy] = useState(false);

  const name =
    profile.display_name?.trim() || profile.username || "Member";
  const username = profile.username;
  const path = profilePath(username) ?? "/";

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/home");
    }
  };

  const share = async () => {
    setMenuOpen(false);
    const result = await shareProfileLink(path, name);
    if (result === "copied") showToast("Link copied");
    else if (result === "error") showToast("Share is unavailable here");
  };

  const copyLink = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(shareUrl(path));
      showToast("Link copied");
    } catch {
      showToast("Copy is unavailable here");
    }
  };

  const toggle = async () => {
    if (networkBusy) return;
    const wasNetworked = networked;
    const next = !wasNetworked;
    const previousCount = networkCount;
    setNetworked(next);
    setNetworkCount(Math.max(0, previousCount + (next ? 1 : -1)));
    setNetworkBusy(true);
    try {
      const result = await toggleNetwork(profile.id);
      if (result.error) {
        setNetworked(wasNetworked);
        setNetworkCount(previousCount);
        showToast(result.error);
        return;
      }
      const actual = typeof result.networked === "boolean" ? result.networked : next;
      if (actual !== next) {
        setNetworked(actual);
        setNetworkCount(
          Math.max(0, previousCount + (actual === wasNetworked ? 0 : actual ? 1 : -1)),
        );
      }
      showToast(actual ? `Networked with ${name}` : `Removed ${name} from network`);
    } catch {
      setNetworked(wasNetworked);
      setNetworkCount(previousCount);
      showToast("Could not update your network.");
    } finally {
      setNetworkBusy(false);
    }
  };

  const openMessage = async () => {
    if (messageBusy) return;
    if (username) {
      router.push(`/messages/dm/${encodeURIComponent(username)}`);
      return;
    }
    setMessageBusy(true);
    try {
      const result = await startDirectConversation(profile.id);
      if (!result.ok) {
        showToast(result.error ?? "Could not start this conversation.");
        return;
      }
      if (result.username) {
        router.push(`/messages/dm/${encodeURIComponent(result.username)}`);
      }
    } catch {
      showToast("Could not start this conversation.");
    } finally {
      setMessageBusy(false);
    }
  };

  const tabs: MobileProfileTabItem[] = [
    { id: "posts", label: "Posts", count: posts.length },
    { id: "reposts", label: "Reposts", count: reposts.length },
    { id: "apps", label: "Apps", count: profile.apps.length },
    { id: "books", label: "Books", count: profile.ebooks.length },
    { id: "groups", label: "Groups", count: profile.groups.length },
  ];

  return (
    <div className="mp-root" data-mp-profile="visitor" data-profile-theme={profile.profile_theme || "default"}>
      <MobileProfileHeader
        isOwn={false}
        name={name}
        username={username}
        verified={Boolean(profile.verified)}
        premiumBadge={Boolean(profile.premium_badge)}
        avatarUrl={profile.avatar_url}
        bannerUrl={profile.banner_url}
        interestLabel={profile.interest_label ?? "Member"}
        networkCount={networkCount}
        networkingCount={networkingCount}
        genderDisplay={profile.genderDisplay}
        bio={profile.bio || profile.goals || ""}
        onBack={goBack}
        onShare={() => void share()}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        onCloseMenu={() => setMenuOpen(false)}
        menu={
          <>
            <button
              type="button"
              role="menuitem"
              className="mp-menu-item"
              onClick={() => void copyLink()}
            >
              <Copy size={16} aria-hidden="true" />
              Copy link
            </button>
            <button
              type="button"
              role="menuitem"
              className="mp-menu-item"
              onClick={() => void share()}
            >
              <Send size={16} aria-hidden="true" />
              Share
            </button>
            <button
              type="button"
              role="menuitem"
              className="mp-menu-item"
              onClick={() => {
                setMenuOpen(false);
                showToast("Report received. We'll review this profile.");
              }}
            >
              <Flag size={16} aria-hidden="true" />
              Report
            </button>
          </>
        }
        onOpenNetwork={() => setSheet("network")}
        onOpenNetworking={() => setSheet("networking")}
        actions={
          <>
            <button
              type="button"
              className="mp-action-pill"
              aria-pressed={networked}
              aria-busy={networkBusy || undefined}
              disabled={networkBusy}
              onClick={() => void toggle()}
            >
              {networked ? "Networked" : "Network"}
              {networked ? (
                <Check size={16} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <Plus size={17} strokeWidth={2.2} aria-hidden="true" />
              )}
            </button>
            <MobileProfileOctButton
              label={`Message ${name}`}
              onClick={() => void openMessage()}
              className="mp-action-oct"
            >
              <MessageCircle size={21} strokeWidth={1.9} aria-hidden="true" />
            </MobileProfileOctButton>
          </>
        }
      />

      <MobileProfileTabs tabs={tabs} active={tab} onChange={setTab} />
      <MobileProfileContent
        activeTab={tab}
        author={{
          id: profile.id,
          name,
          username,
          avatarUrl: profile.avatar_url,
          verified: Boolean(profile.verified),
          premiumBadge: Boolean(profile.premium_badge),
        }}
        posts={posts}
        reposts={reposts}
        reposterName={name}
        apps={profile.apps}
        books={profile.ebooks}
        groups={profile.groups}
        isOwn={false}
        showToast={showToast}
      />

      {sheet ? (
        <MobileNetworkSheet
          title={sheet === "network" ? "Network" : "Networking"}
          people={sheet === "network" ? networkConnections : networkingPeople}
          totalCount={sheet === "network" ? networkCount : networkingCount}
          onClose={() => setSheet(null)}
        />
      ) : null}

      <MobileProfileToast message={toast} />
    </div>
  );
}

export default MobileVisitorProfile;
