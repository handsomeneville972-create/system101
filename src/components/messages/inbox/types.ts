import type { ChatMsg, MessagePresence } from "@/lib/messages-reference";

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
  /** Real profile route when the member has a Supabase profile. */
  realProfileHref: string | null;
  /** Supabase profile id when the contact exists in the database. */
  realPeerId: string | null;
  conversationId: string | null;
  messages: ChatMsg[];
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
};
