export type GroupSection = "chat" | "suggy" | "members" | "shelf";

export const GROUP_SECTION_LABEL: Record<GroupSection, string> = {
  chat: "Chat",
  "suggy": "Signals",
  members: "Members",
  shelf: "Shelf",
};

export type GroupMenuAction = "info" | "pinned" | "mute" | "leave";
