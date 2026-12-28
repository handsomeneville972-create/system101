import type { ChatMsg, MessagePresence } from "@/lib/messages-reference";
import type { RoomsBundle } from "@/lib/chat-rooms";

export type ConversationView = {
  /** Stable UI key: `ref:<id>` or `real:<username|peerId>`. */
  key: string;
  kind: "reference" | "real" | "group";
  groupSlug?: string | null;
  id: string;
  name: string;
  handle: string;
  username: string;
  avatar: string | null;
  note: string;
  presence: MessagePresence;
  activeNow: boolean;
  unread: number;
  preview: string;
  time: string;
  muted: boolean;
  blocked: boolean;
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  markedUnread: boolean;
  /** Real profile route when the member has a Supabase profile. */
  realProfileHref: string | null;
  /** Supabase profile id when the contact exists in the database. */
  realPeerId: string | null;
  conversationId: string | null;
  messages: ChatMsg[];
  /** Latest room emoji + name shown before the list preview. */
  lastRoomEmoji?: string | null;
  lastRoomName?: string | null;
  lastRoomId?: string | null;
};

export type RealThreadPayload = {
  key: string;
  conversationId: string | null;
  peer: {
    id: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  };
  me: { id: string; name: string; avatarUrl?: string | null };
  messages: import("@/lib/data/direct-messages").DirectMessage[];
  hasMore?: boolean;
  pinned?: import("@/lib/data/messages").PinnedMessage[];
  roomId?: string | null;
  rooms?: RoomsBundle | null;
  lastRoomEmoji?: string | null;
  lastRoomName?: string | null;
  lastRoomId?: string | null;
  totalUnread?: number;
  peerLastReadAt?: string | null;
};
