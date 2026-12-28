/**
 * Seed data for the standalone Settings section.
 * Mirrors the extracted Settings reference source with every notification
 * toggle made explicit in the default state object.
 */

export const SETTINGS_LOGO = "/messages/logo.jpg";

export type SettingsViewName =
  | "home"
  | "profile"
  | "findem"
  | "suggy"
  | "group"
  | "messages"
  | "notifications"
  | "ebooku"
  | "apps"
  | "bookmarks"
  | "settings"
  | "dashboard";

export type LegalKind = "terms" | "privacy" | "about" | "help" | "copyright";

export type SheetKind =
  | LegalKind
  | "account"
  | "editProfile"
  | null;

export type SettingValue = string | number | boolean | string[];
export type Settings = Record<string, SettingValue>;

export type Group = {
  id: string;
  name: string;
  members: string;
  online: number;
  blurb: string;
};

export const groups: Group[] = [];

export const CATEGORIES = [
  "Account",
  "Profile",
  "Privacy and Safety",
  "Network",
  "Notifications",
  "Messages",
  "Group Chat",
  "Signals",
  "Home Feed",
  "Guilds",
  "Shelf",
  "Apps",
  "Media and Uploads",
  "Display",
  "Accessibility",
  "Security",
  "Data",
  "Legal",
] as const;

export const PROFILE_CATEGORIES = [
  "Builder",
  "Creator",
  "Business and Startups",
  "Developer",
  "Designer",
  "Author",
  "Founder",
] as const;

export const DEFAULT_NOTIFICATION_TOPICS: [string, string][] = [
  ["Messages", "notifMessages"],
  ["Group Chat mentions", "notifGroupMentions"],
  ["Signal passed", "notifSuggyPassed"],
  ["Signal voting ending", "notifSuggyEnding"],
  ["New network connections", "notifNetwork"],
  ["Shelf sales and reviews", "notifEbooku"],
  ["Apps updates", "notifApps"],
];

export const DEFAULT_SETTINGS: Settings = {
  displayName: "",
  username: "",
  email: "",
  phone: "",
  genderDisplay: "prefer_not_to_say",
  accountCategory: "Builder",
  category: "Builder",
  bio: "",
  showNetworkingCount: true,
  showOnlineWeb: true,
  profileVisibility: "Public",
  whoCanMessage: "Network only",
  whoCanAddToGroups: "Network only",
  discoverableFindem: true,
  activityStatus: true,
  approveNetworkRequests: true,
  appearSuggested: true,
  networkListVisibility: "Network only",
  notifMessagesPush: true,
  notifMessagesEmail: true,
  notifGroupMentionsPush: true,
  notifGroupMentionsEmail: true,
  notifSuggyPassedPush: true,
  notifSuggyPassedEmail: true,
  notifSuggyEndingPush: true,
  notifSuggyEndingEmail: true,
  notifNetworkPush: true,
  notifNetworkEmail: true,
  notifEbookuPush: true,
  notifEbookuEmail: true,
  notifAppsPush: true,
  notifAppsEmail: true,
  readReceipts: true,
  typingIndicator: true,
  messageRequests: true,
  mediaAutoDownload: false,
  enterToSend: true,
  groupMentionNotifs: true,
  pinnedSignalAlerts: true,
  whoCanAttach: "Everyone",
  slowMode: "Off",
  suggyDefaultGroup: "",
  suggyDuration: "48h",
  voteVisibility: "Group only",
  commentsOnMySuggy: true,
  shelfSuggy: true,
  shelfApps: true,
  shelfBooks: true,
  shelfGroups: true,
  showTrending: true,
  showSuggested: true,
  interests: [],
  activeFirstSorting: true,
  locationSuggestions: false,
  authorStorefront: true,
  currency: "KSh",
  reviewNotifications: true,
  libraryVisibility: "Public",
  appUpdateNotifications: true,
  installPermissions: "Ask first",
  developerName: "",
  imageQuality: "High",
  autoCompress: true,
  attachPdf: true,
  attachImages: true,
  attachGif: true,
  attachEmoji: true,
  sidebarDefault: "collapsed",
  hoverSpin: true,
  reduceMotion: false,
  textSize: 100,
  highContrast: false,
  screenReaderLabels: true,
  twoFactor: false,
  loginAlerts: true,
} as const;

export function createDefaultSettings(): Settings {
  return {
    ...DEFAULT_SETTINGS,
    interests: [...(DEFAULT_SETTINGS.interests as string[])],
  };
}

export const DEFAULT_BLOCKED_ACCOUNTS: string[] = [];
export const DEFAULT_MUTED_ACCOUNTS: string[] = [];
export const DEFAULT_SESSIONS = ["This device"];
