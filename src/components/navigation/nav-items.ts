import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  House,
  LayoutGrid,
  Lightbulb,
  MessageCircle,
  Sparkles,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type NavBadge = "messages" | "notifications" | "group";

export type PrimaryNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Image mark used instead of the lucide icon (for example the Keenlea logo). */
  logo?: string;
  badge?: NavBadge;
  avatar?: boolean;
};

/** The reference De'System sidebar order. */
export const PRIMARY_NAV: PrimaryNavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/profile", label: "Profile", icon: UserRound, avatar: true },
  { href: "/findem", label: "Guilds", icon: Compass },
  { href: "/suggy", label: "Signals", icon: Lightbulb },
  { href: "/keenlea", label: "Keenlea", icon: Sparkles, logo: "/keenlea/keenlea-mark.png" },
  { href: "/groups", label: "Group Chat", icon: UsersRound, badge: "group" },
  { href: "/messages", label: "Messages", icon: MessageCircle, badge: "messages" },
  {
    href: "/notifications",
    label: "Inbox",
    icon: Bell,
    badge: "notifications",
  },
  { href: "/ebooku", label: "Shelf", icon: BookOpen },
  { href: "/apps", label: "Apps", icon: LayoutGrid },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
];

/** Compact bottom navigation for phones (more routes live in More). */
export const MOBILE_NAV: PrimaryNavItem[] = [
  "/home",
  "/findem",
  "/notifications",
  "/messages",
  "/profile",
]
  .map((href) => PRIMARY_NAV.find((item) => item.href === href))
  .filter((item): item is PrimaryNavItem => Boolean(item));

export const SHEET_LINKS = [
  { href: "/apps", label: "Apps", icon: LayoutGrid },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/ebooku", label: "Shelf", icon: BookOpen },
  { href: "/suggy", label: "Signals", icon: Lightbulb },
  { href: "/keenlea", label: "Keenlea", icon: Sparkles, logo: "/keenlea/keenlea-mark.png" },
  { href: "/groups", label: "Group Chat", icon: UsersRound },
];

export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "U"
  );
}
