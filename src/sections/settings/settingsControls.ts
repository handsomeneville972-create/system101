import {
  DEFAULT_NOTIFICATION_TOPICS,
  PROFILE_CATEGORIES,
  groups,
} from "./settingsData";

export type SettingControlType =
  | "toggle"
  | "select"
  | "segmented"
  | "text"
  | "row"
  | "danger"
  | "locked"
  | "slider"
  | "chips"
  | "blocked"
  | "muted"
  | "sessions"
  | "storage"
  | "button";

export type SettingControl = {
  id: string;
  label: string;
  desc?: string;
  type: SettingControlType;
  options?: string[];
  action?: string;
};

export type SettingCategory = {
  name: string;
  controls: SettingControl[];
};

const CATEGORY_OPTIONS = [...PROFILE_CATEGORIES];

export function buildSettingCategories(myAppsCount: number): SettingCategory[] {
  const t = (id: string, label: string, desc?: string): SettingControl => ({
    id,
    label,
    desc,
    type: "toggle",
  });
  const sel = (
    id: string,
    label: string,
    options: string[],
    desc?: string
  ): SettingControl => ({ id, label, options, desc, type: "select" });
  const seg = (
    id: string,
    label: string,
    options: string[],
    desc?: string
  ): SettingControl => ({ id, label, options, desc, type: "segmented" });
  const txt = (id: string, label: string, desc?: string): SettingControl => ({
    id,
    label,
    desc,
    type: "text",
  });
  const row = (
    id: string,
    label: string,
    action: string,
    desc?: string
  ): SettingControl => ({ id, label, action, desc, type: "row" });

  return [
    {
      name: "Account",
      controls: [
        txt("displayName", "Display name"),
        txt("username", "Username"),
        txt("email", "Email"),
        txt("phone", "Phone"),
        sel("accountCategory", "Account category", CATEGORY_OPTIONS),
        row(
          "deactivate",
          "Deactivate account",
          "deactivate",
          "Hide your profile until you sign back in"
        ),
        {
          id: "deleteAccount",
          label: "Delete account",
          desc: "Permanently remove your account and signals",
          type: "danger",
          action: "delete",
        },
      ],
    },
    {
      name: "Profile",
      controls: [
        txt("bio", "Bio"),
        sel("category", "Category", CATEGORY_OPTIONS),
        row("profilePicture", "Profile picture", "photo", "Octagon avatar"),
        row("banner", "Banner", "photo", "Honeycomb banner"),
        row("editProfile", "Edit profile", "editProfile"),
        t("showNetworkingCount", "Show networking count"),
        t("showOnlineWeb", "Show online web on my profile"),
        seg("profileVisibility", "Profile visibility", [
          "Public",
          "Network only",
        ]),
      ],
    },
    {
      name: "Privacy and Safety",
      controls: [
        seg("whoCanMessage", "Who can message me", [
          "Network only",
          "Everyone",
        ]),
        seg("whoCanAddToGroups", "Who can add me to groups", [
          "Network only",
          "Everyone",
          "Nobody",
        ]),
        { id: "blockedAccounts", label: "Blocked accounts", type: "blocked" },
        { id: "mutedAccounts", label: "Muted accounts", type: "muted" },
        t("discoverableFindem", "Discoverable in Find'em"),
        t(
          "activityStatus",
          "Activity status",
          "Show the green web when you are online"
        ),
      ],
    },
    {
      name: "Network",
      controls: [
        t("approveNetworkRequests", "Approve network requests"),
        t("appearSuggested", "Appear in Suggested to network"),
        seg("networkListVisibility", "Network list visibility", [
          "Public",
          "Network only",
          "Only me",
        ]),
      ],
    },
    {
      name: "Notifications",
      controls: DEFAULT_NOTIFICATION_TOPICS.flatMap(([label, base]) => [
        t(`${base}Push`, `${label} — push`),
        t(`${base}Email`, `${label} — email`),
      ]),
    },
    {
      name: "Messages",
      controls: [
        t("readReceipts", "Read receipts"),
        t("typingIndicator", "Typing indicator"),
        t(
          "messageRequests",
          "Message requests",
          "Let people outside your network request to message you"
        ),
        t("mediaAutoDownload", "Media auto download"),
        t("enterToSend", "Enter to send"),
      ],
    },
    {
      name: "Group Chat",
      controls: [
        t("groupMentionNotifs", "Mention notifications"),
        t("pinnedSignalAlerts", "Pinned signal alerts"),
        sel("whoCanAttach", "Who can attach PDF, Images, GIF, Emoji", [
          "Everyone",
          "Network only",
          "Admins only",
        ]),
        sel("slowMode", "Default slow mode", [
          "Off",
          "10 seconds",
          "30 seconds",
          "1 minute",
        ]),
      ],
    },
    {
      name: "Suggy",
      controls: [
        sel(
          "suggyDefaultGroup",
          "Default group",
          groups.map((group) => group.name)
        ),
        seg("suggyDuration", "Default duration", ["24h", "48h", "72h"]),
        {
          id: "passThreshold",
          label: "Pass threshold",
          desc: "Locked by the network — every Suggy passes at the same bar",
          type: "locked",
        },
        seg("voteVisibility", "Vote visibility", [
          "Group only",
          "Public",
          "Only me",
        ]),
        t("commentsOnMySuggy", "Comments on my Suggy"),
      ],
    },
    {
      name: "Home Feed",
      controls: [
        t("shelfSuggy", "Suggy showcase shelf"),
        t("shelfApps", "Apps showcase shelf"),
        t("shelfBooks", "Books showcase shelf"),
        t("shelfGroups", "Groups showcase shelf"),
        t("showTrending", "Show trending hashtags"),
        t("showSuggested", "Show suggested to network"),
      ],
    },
    {
      name: "Find'em",
      controls: [
        { id: "interests", label: "My interests", type: "chips" },
        t("activeFirstSorting", "Active first sorting by default"),
        t("locationSuggestions", "Location based suggestions"),
      ],
    },
    {
      name: "Ebooku",
      controls: [
        t("authorStorefront", "Author storefront"),
        row(
          "payoutMethod",
          "Payout method",
          "payout",
          "Where Ebooku sales are paid out"
        ),
        sel("currency", "Currency", ["KSh", "USD", "EUR", "GBP"]),
        t("reviewNotifications", "Review notifications"),
        seg("libraryVisibility", "Library visibility", [
          "Public",
          "Network only",
          "Only me",
        ]),
      ],
    },
    {
      name: "Apps",
      controls: [
        row(
          "myApps",
          "My uploaded apps",
          "apps",
          myAppsCount === 1
            ? "1 app uploaded by you"
            : `${myAppsCount} apps uploaded by you`
        ),
        t("appUpdateNotifications", "App update notifications"),
        sel("installPermissions", "Install permissions", [
          "Ask first",
          "Allow network apps",
          "Never",
        ]),
        txt("developerName", "Developer display name"),
      ],
    },
    {
      name: "Media and Uploads",
      controls: [
        sel("imageQuality", "Image quality", [
          "Original",
          "High",
          "Data saver",
        ]),
        t("autoCompress", "Auto compress"),
        t("attachPdf", "Allow PDF attachments"),
        t("attachImages", "Allow image attachments"),
        t("attachGif", "Allow GIF attachments"),
        t("attachEmoji", "Allow Emoji"),
        { id: "storageUsage", label: "Storage usage", type: "storage" },
      ],
    },
    {
      name: "Display",
      controls: [
        {
          id: "darkMode",
          label: "Dark mode",
          desc: "De'System is dark only",
          type: "locked",
        },
        sel("sidebarDefault", "Sidebar default", ["collapsed", "expanded"]),
        t("hoverSpin", "Hover spin animation"),
        t("reduceMotion", "Reduce motion"),
      ],
    },
    {
      name: "Accessibility",
      controls: [
        { id: "textSize", label: "Text size", type: "slider" },
        t("highContrast", "High contrast silver"),
        t("reduceMotion", "Reduce motion"),
        t("screenReaderLabels", "Screen reader labels"),
      ],
    },
    {
      name: "Security",
      controls: [
        row("changePassword", "Change password", "password"),
        t("twoFactor", "Two factor authentication"),
        { id: "activeSessions", label: "Active sessions", type: "sessions" },
        t("loginAlerts", "Login alerts"),
      ],
    },
    {
      name: "Data",
      controls: [
        {
          id: "downloadData",
          label: "Download my data",
          type: "button",
          action: "download",
        },
        {
          id: "clearCache",
          label: "Clear cache",
          type: "button",
          action: "cache",
        },
        {
          id: "storageSummary",
          label: "Storage summary",
          desc: "Posts, messages, apps, and settings saved in the web",
          type: "storage",
        },
      ],
    },
    {
      name: "Legal",
      controls: [
        row("legalTerms", "Terms", "terms"),
        row("legalPrivacy", "Privacy", "privacy"),
        row("legalCopyright", "Copyright", "copyright"),
        row("legalAbout", "About", "about"),
        row("legalHelp", "Help", "help"),
      ],
    },
  ];
}
