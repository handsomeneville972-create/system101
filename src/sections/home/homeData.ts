/** Types and brand constants for the real-data Home surface. */

export const HOME_LOGO = "/messages/logo.jpg";

export type HomeSection =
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

export type HomeSheetKind =
  | "createSuggy"
  | "network"
  | "apps"
  | "books"
  | "groups"
  | "createGroup"
  | "uploadApp"
  | "editProfile"
  | "signout";

export type HomeProfileDetail = {
  name: string;
  handle?: string;
  avatar?: string | null;
  note?: string;
};

export type Person = {
  id: string;
  name: string;
  handle: string;
  note?: string;
  avatar?: string | null;
};
