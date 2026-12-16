export type LandingStep = {
  number: string;
  title: string;
  body: string;
};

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

export const TRUST_POINTS = [
  "Small, member-run rooms. No public follower counts.",
  "Join requests are voted on by the room.",
  "Private files. Downloads use signed links.",
  "No advertising trackers. Analytics are aggregate.",
];
