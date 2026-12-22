import {
  BarChart3,
  BookOpen,
  GraduationCap,
  House,
  LayoutGrid,
  Lightbulb,
  Network,
  UsersRound,
  Wallet,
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
  { href: "/findem", label: "Find'em", icon: UsersRound },
  { href: "/ebooku", label: "Ebooku", icon: BookOpen },
  { href: "/suggy", label: "Suggy", icon: Lightbulb },
  { href: "/decourse", label: "De-Course", icon: GraduationCap },
  { href: "/apps", label: "Apps", icon: LayoutGrid },
];

export const WORK_NAV: NavItem[] = [
  { href: "/dashboard/apps", label: "My apps", icon: BarChart3 },
  { href: "/dashboard/earnings", label: "Earnings", icon: Wallet },
];

export const COMPANY_LINKS: TextLink[] = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];
