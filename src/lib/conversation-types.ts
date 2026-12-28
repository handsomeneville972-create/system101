export type ConversationPreference = {
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  muted: boolean;
  markedUnread: boolean;
};

export const DEFAULT_CONVERSATION_PREFERENCE: ConversationPreference = {
  pinned: false,
  favorite: false,
  archived: false,
  muted: false,
  markedUnread: false,
};

export type InboxFilter = "all" | "unread" | "favorites" | "archived";
