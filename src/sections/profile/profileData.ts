/** Types and brand constants for the real-data Profile surface. */

export const PROFILE_LOGO = "/messages/logo.jpg";

export type ProfileSection =
  | "home"
  | "profile"
  | "findem"
  | "suggy"
  | "group"
  | "messages"
  | "notifications"
  | "ebooku"
  | "apps"
  | "settings"
  | "dashboard";

export type ProfileSheetKind = "editProfile" | "network" | "account" | "uploadApp";

export type ProfilePersonDetail = {
  name: string;
  handle?: string;
  avatar?: string | null;
  note?: string;
};

export type OwnProfile = {
  displayName: string;
  handle: string;
  category: string;
  bio: string;
};

export type Person = {
  id: string;
  name: string;
  handle: string;
  note?: string;
  tone?: string;
  avatar?: string | null;
};
