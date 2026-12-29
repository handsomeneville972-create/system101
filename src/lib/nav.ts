import {
  BookOpen,
  GraduationCap,
  House,
  LayoutGrid,
  Lightbulb,
  Network,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  external?: boolean;
};

export type TextLink = {
  href: string;
  label: string;
};

export const NAV_LINKS: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/network", label: "Network", icon: Network },
  { href: "/findem", label: "Guilds", icon: UsersRound },
  { href: "/ebooku", label: "Shelf", icon: BookOpen },
  { href: "/suggy", label: "Signals", icon: Lightbulb },
  { href: "/decourse", label: "De-Course", icon: GraduationCap },
  { href: "/apps", label: "Apps", icon: LayoutGrid },
];

export const COMPANY_LINKS: TextLink[] = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/legal/terms", label: "Terms" },
];
