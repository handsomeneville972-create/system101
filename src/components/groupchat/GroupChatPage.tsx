"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MenuButton } from "@/components/shell/MenuButton";
import { setGroupChatUnread } from "@/components/shell/groupchat-unread";
import { markSidebarSectionSeen } from "@/components/shell/sidebar-seen";
import {
  GroupChat,
  bookCoverDefault,
  buildJoinedGroups,
  ownAvatar,
  people,
  roleOf,
  seedGroupChat,
  seedGroupThreads,
  seedGroupsFull,
  seedPinnedSignal,
  type Book,
  type ChatAttachment,
  type ChatMsg,
  type GroupFull,
  type Person,
} from "./GroupChat";
import {
  BookSummarySheet,
  GroupManageSheet,
  MemberProfileSheet,
  type ProfileSheetPerson,
} from "./GroupSheets";

type Panel = "members" | "shelf" | null;
type ManageState = {
  group: GroupFull;
  mode: "profile" | "settings";
  focus?: string;
};
type StoredGroupChat = {
  groupFulls: GroupFull[];
  readGroups: string[];
  groupMessages: ChatMsg[];
  extraThreads: Record<string, ChatMsg[]>;
  networked: string[];
  pinnedMinimized: boolean;
};

const cleanMessages = (messages: ChatMsg[]) =>
  messages.filter(
    (message) =>
      !(message.attachment && message.attachment.url.startsWith("blob:"))
  );

export function GroupChatPage({
  userId,
  meName,
  myProfileHref,
}: {
  userId: string;
  meName: string;
  myProfileHref: string;
}) {
  const router = useRouter();
  const storageKey = `ds.groupchat.v1:${userId}`;
  const hydratedRef = useRef(false);
  const [groupFulls, setGroupFulls] = useState<GroupFull[]>(() => seedGroupsFull);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [readGroups, setReadGroups] = useState<Set<string>>(() => new Set());
  const [groupMessages, setGroupMessages] = useState<ChatMsg[]>(() => seedGroupChat);
  const [extraThreads, setExtraThreads] = useState<Record<string, ChatMsg[]>>(
    () => seedGroupThreads
  );
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [networked, setNetworked] = useState<Set<string>>(() => new Set());
  const [pinnedMinimized, setPinnedMinimized] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const membersScrollRef = useRef(0);
  const [manage, setManage] = useState<ManageState | null>(null);
  const [profilePerson, setProfilePerson] = useState<ProfileSheetPerson | null>(null);
  const [book, setBook] = useState<Book | null>(null);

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

  // Keep the two-pane surface locked to the viewport like the standalone app.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Opening Group Chat counts as viewing every group, so all unread counts
  // clear and stay cleared across reloads.
  useEffect(() => {
    markSidebarSectionSeen("group", userId);
  }, [userId]);

  // Restore saved Group Chat state after mount so SSR/first paint stay deterministic.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      let nextGroups = groupFulls;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<StoredGroupChat>;
          if (
            Array.isArray(saved.groupFulls) &&
            saved.groupFulls.some((group) => group?.id === "g1")
          ) {
            nextGroups = saved.groupFulls;
            setGroupFulls(saved.groupFulls);
          }
          if (Array.isArray(saved.groupMessages)) {
            setGroupMessages(saved.groupMessages);
          }
          if (saved.extraThreads && typeof saved.extraThreads === "object") {
            setExtraThreads(saved.extraThreads);
          }
          if (Array.isArray(saved.networked)) {
            setNetworked(new Set(saved.networked));
          }
          if (typeof saved.pinnedMinimized === "boolean") {
            setPinnedMinimized(saved.pinnedMinimized);
          }
        }
      } catch {
        // Ignore malformed or unavailable local storage.
      }
      setReadGroups(new Set(nextGroups.map((group) => group.id)));
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
    // groupFulls is the initial seed; saved groups are applied inside once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const payload: StoredGroupChat = {
        groupFulls,
        readGroups: Array.from(readGroups),
        groupMessages: cleanMessages(groupMessages),
        extraThreads: Object.fromEntries(
          Object.entries(extraThreads).map(([id, list]) => [id, cleanMessages(list)])
        ),
        networked: Array.from(networked),
        pinnedMinimized,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // State still lives in memory when storage is unavailable.
    }
  }, [
    storageKey,
    groupFulls,
    readGroups,
    groupMessages,
    extraThreads,
    networked,
    pinnedMinimized,
  ]);

  const groupsList = buildJoinedGroups(groupFulls, readGroups, groupMessages);
  const activeGroup =
    groupsList.find((group) => group.id === activeGroupId) ?? null;
  const messages =
    activeGroupId && activeGroupId !== "g1"
      ? extraThreads[activeGroupId] ?? []
      : groupMessages;
  const totalUnread = groupsList.reduce((sum, group) => sum + group.unread, 0);

  useEffect(() => {
    setGroupChatUnread(totalUnread);
  }, [totalUnread]);

  const openPersonProfile = (name: string, handle?: string, avatar?: string, note?: string) => {
    if (name === "Captain Levi" || name === meName) {
      setProfilePerson({
        id: "captain",
        name: meName,
        handle: "@captainlevi",
        avatar: ownAvatar,
        note: "Your profile",
        isSelf: true,
      });
      return;
    }
    const match = Object.values(people).find(
      (person) => person.name === name || (handle && person.handle === handle)
    );
    const person: Person = match ?? {
      id: name.toLowerCase().replace(/\s+/g, "-"),
      name,
      handle: handle ?? "",
      avatar: avatar ?? ownAvatar,
      note: note ?? "",
    };
    setProfilePerson({ ...person, isSelf: false });
  };

  // Profile clicks inside GroupChat also dispatch this window event.
  useEffect(() => {
    const onProfile = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          name?: string;
          handle?: string;
          avatar?: string;
          note?: string;
        }>
      ).detail;
      if (!detail?.name) return;
      openPersonProfile(detail.name, detail.handle, detail.avatar, detail.note);
    };
    window.addEventListener("desystem:open-profile", onProfile);
    return () => window.removeEventListener("desystem:open-profile", onProfile);
    // openPersonProfile closes over meName only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meName]);

  const openMemberProfile = (personId: string | null) => {
    if (personId === null || personId === "captain" || personId === "owner") {
      setProfilePerson({
        id: "captain",
        name: meName,
        handle: "@captainlevi",
        avatar: ownAvatar,
        note: "Your profile",
        isSelf: true,
      });
      return;
    }
    const role =
      activeGroup?.full.members.find((member) => member.id === personId)?.role ??
      groupFulls
        .flatMap((group) => group.members)
        .find((member) => member.id === personId)?.role;
    const base = people[personId] ?? {
      id: personId,
      name: personId,
      handle: `@${personId}`,
      avatar: ownAvatar,
      note: "",
    };
    setProfilePerson({ ...base, role, isSelf: false });
  };

  const sendMessage = (
    text: string,
    replyTo?: string,
    attachment?: ChatAttachment
  ) => {
    const message: ChatMsg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      own: true,
      name: meName,
      avatar: ownAvatar,
      text,
      time: "now",
    };
    if (replyTo) message.replyTo = replyTo;
    if (attachment) message.attachment = attachment;
    if (activeGroupId && activeGroupId !== "g1") {
      setExtraThreads((previous) => ({
        ...previous,
        [activeGroupId]: [...(previous[activeGroupId] ?? []), message],
      }));
    } else {
      setGroupMessages((previous) => [...previous, message]);
    }
  };

  const handleMessagePerson = (person: Person | string) => {
    const id = typeof person === "string" ? person : person.id;
    setProfilePerson(null);
    router.push(id ? `/messages?to=${encodeURIComponent(id)}` : "/messages");
  };

  const handleToggleNetwork = (person: Person) => {
    setNetworked((previous) => {
      const next = new Set(previous);
      const added = !next.has(person.id);
      if (added) next.add(person.id);
      else next.delete(person.id);
      showToast(
        added
          ? `${person.name} added to your network`
          : `${person.name} removed from your network`
      );
      return next;
    });
  };

  const handleUpdateGroup = (updated: GroupFull, message?: string) => {
    setGroupFulls((previous) =>
      previous.map((group) => (group.id === updated.id ? updated : group))
    );
    setManage((previous) =>
      previous && previous.group.id === updated.id
        ? { ...previous, group: updated }
        : previous
    );
    if (message) showToast(message);
  };

  return (
    <div className="h-dvh max-h-dvh w-full overflow-hidden bg-[var(--bg)] px-3 md:px-4">
      <GroupChat
        mobileLogo={<MenuButton className="-ml-1.5 md:hidden" />}
        groupsList={groupsList}
        activeGroup={activeGroup}
        onEnterGroup={(id) => {
          setReadGroups((previous) => {
            if (previous.has(id)) return previous;
            const next = new Set(previous);
            next.add(id);
            return next;
          });
          setActiveGroupId(id);
          setOpenMenu(null);
          setPanel(null);
        }}
        onBackToList={() => {
          setActiveGroupId(null);
          setPanel(null);
          setOpenMenu(null);
        }}
        onCreateGroupRequest={() => router.push("/groups/new")}
        onUpdateGroup={handleUpdateGroup}
        onViewGroup={(group, mode, focus) => {
          const effectiveMode =
            mode === "settings" && roleOf(group) === "Member" ? "profile" : mode;
          setManage({ group, mode: effectiveMode, focus });
          setOpenMenu(null);
        }}
        onDeleteGroup={(group) => {
          setGroupFulls((previous) =>
            previous.filter((item) => item.id !== group.id)
          );
          setActiveGroupId((current) => (current === group.id ? null : current));
          setManage((previous) =>
            previous?.group.id === group.id ? null : previous
          );
          showToast(`${group.name} deleted`);
        }}
        pinned={seedPinnedSignal}
        pinnedMinimized={pinnedMinimized}
        setPinnedMinimized={setPinnedMinimized}
        messages={messages}
        onSend={sendMessage}
        openMenu={openMenu}
        setOpenMenu={setOpenMenu}
        showToast={showToast}
        onOpenSuggy={() => router.push("/suggy")}
        onCreateSuggy={() => router.push("/suggy")}
        onMessagePerson={(id) => handleMessagePerson(id)}
        panel={panel}
        setPanel={setPanel}
        membersScrollRef={membersScrollRef}
        onOpenMemberProfile={openMemberProfile}
        networked={networked}
        onToggleNetwork={handleToggleNetwork}
        bookCover={bookCoverDefault}
        onSelectBook={(selected) => setBook(selected)}
      />

      {manage ? (
        <GroupManageSheet
          key={`${manage.group.id}:${manage.mode}:${manage.focus ?? ""}`}
          group={manage.group}
          mode={manage.mode}
          focus={manage.focus}
          onClose={() => setManage(null)}
          onUpdateGroup={handleUpdateGroup}
          onEnterGroup={(id) => {
            setReadGroups((previous) => new Set(previous).add(id));
            setActiveGroupId(id);
          }}
        />
      ) : null}

      {profilePerson ? (
        <MemberProfileSheet
          key={`${profilePerson.id}:${profilePerson.isSelf ? "self" : "other"}`}
          person={profilePerson}
          networked={networked.has(profilePerson.id)}
          onClose={() => setProfilePerson(null)}
          onMessage={(person) => handleMessagePerson(person)}
          onToggleNetwork={handleToggleNetwork}
          onOpenOwnProfile={() => router.push(myProfileHref)}
        />
      ) : null}

      {book ? (
        <BookSummarySheet
          key={book.id}
          book={book}
          cover={bookCoverDefault}
          onClose={() => setBook(null)}
          onBrowse={() => router.push("/ebooku")}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="menu-in fixed bottom-5 left-1/2 z-[95] max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-[var(--line-strong)] bg-[var(--surface-2)] px-4 py-2.5 text-[13px] font-semibold text-zinc-100 shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
