import {
  CircleHelp,
  FileText,
  Info,
  MessageCircleQuestion,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export const LEGAL_SUPPORT_EMAIL = "support@system101.network";

export type LegalNavItem = {
  id: "terms" | "privacy" | "about" | "help" | "faq";
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
};

export const LEGAL_NAV_ITEMS: LegalNavItem[] = [
  {
    id: "terms",
    label: "Terms",
    href: "/legal/terms",
    description: "Rules for using De'System",
    icon: FileText,
  },
  {
    id: "privacy",
    label: "Privacy",
    href: "/privacy",
    description: "What we store and why",
    icon: ShieldCheck,
  },
  {
    id: "about",
    label: "About",
    href: "/about",
    description: "The network and its purpose",
    icon: Info,
  },
  {
    id: "help",
    label: "Help",
    href: "/help",
    description: "Answers, guides and support",
    icon: CircleHelp,
  },
  {
    id: "faq",
    label: "FAQ",
    href: "/faq",
    description: "Quick answers to common questions",
    icon: MessageCircleQuestion,
  },
];
