import {
  Bell,
  Bookmark,
  Compass,
  House,
  MessageCircle,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type PrimaryNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "messages" | "notifications";
};

export const PRIMARY_NAV: PrimaryNavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/findem", label: "Explore", icon: Compass },
  {
    href: "/notifications",
    label: "Notifications",
    icon: Bell,
    badge: "notifications",
  },
  { href: "/messages", label: "Messages", icon: MessageCircle, badge: "messages" },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/profile", label: "Profile", icon: UserRound },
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
