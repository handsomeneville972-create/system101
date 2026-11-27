import {
  BookOpen,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export type LandingFeature = {
  title: string;
  body: string;
  href: string;
  link: string;
  icon: LucideIcon;
};

export type LandingStep = {
  number: string;
  title: string;
  body: string;
};

export type LandingLibraryItem = {
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  link: string;
};

export const FEATURES: LandingFeature[] = [
  {
    title: "Rooms that stay small",
    body: "Member-run groups built around one interest. You request to join, and the room decides.",
    href: "/findem",
    link: "Find your people",
    icon: UsersRound,
  },
  {
    title: "Decisions you can see",
    body: "Signals pass at 80% of cast votes after 48 hours. Dissent is recorded, not buried.",
    href: "/how-it-works",
    link: "How voting works",
    icon: Lightbulb,
  },
  {
    title: "A library for your work",
    body: "Publish free or paid ebooks, keep 90% of every sale, and let readers leave verified reviews.",
    href: "/ebooku",
    link: "Browse Ebooku",
    icon: BookOpen,
  },
  {
    title: "Courses worth finishing",
    body: "Teach with YouTube or Vimeo, attach notes, and give members something they can use.",
    href: "/decourse",
    link: "Browse De-Course",
    icon: GraduationCap,
  },
  {
    title: "An app directory",
    body: "Show what you built, who it is for, and where to find it. One listing, one flat fee.",
    href: "/apps",
    link: "Browse apps",
    icon: LayoutGrid,
  },
  {
    title: "A profile that shows the work",
    body: "Your groups, books, courses and published apps in one place. Reputation earned, not bought.",
    href: "/auth/sign-up",
    link: "Create your account",
    icon: ShieldCheck,
  },
];

export const STEPS: LandingStep[] = [
  {
    number: "01",
    title: "Create your account",
    body: "One account for every room you are voted into. It is free to join.",
  },
  {
    number: "02",
    title: "Find your room",
    body: "Browse twelve interests, accept an invite, or request to join a group that fits.",
  },
  {
    number: "03",
    title: "Decide together",
    body: "Post a signal, hear the room, and settle it with an 80% vote inside 48 hours.",
  },
  {
    number: "04",
    title: "Share your work",
    body: "Publish a book, teach a course, or list the app you built. Keep the credit.",
  },
];

export const LIBRARY: LandingLibraryItem[] = [
  {
    eyebrow: "Ebooku",
    title: "Books from members.",
    body: "Free or paid, with a $2.99 minimum. Authors keep 90% of every sale.",
    href: "/ebooku",
    link: "Browse the library",
  },
  {
    eyebrow: "De-Course",
    title: "Courses from members.",
    body: "Watch free. Teach free. YouTube or Vimeo, with optional notes attached.",
    href: "/decourse",
    link: "Browse courses",
  },
  {
    eyebrow: "Apps",
    title: "Tools built by members.",
    body: "A directory of member apps with the story behind them. One listing, one flat fee.",
    href: "/apps",
    link: "Browse apps",
  },
];

export const TRUST_POINTS = [
  "Small, member-run rooms. No public follower counts.",
  "One member, one account. Join requests are voted on.",
  "Private files. Downloads use signed links.",
  "No advertising trackers. Analytics are aggregate.",
];
