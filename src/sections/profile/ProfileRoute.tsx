"use client";

import { ProfilePage, type ProfilePageProps } from "./ProfilePage";

export function ProfileRoute(props: ProfilePageProps) {
  return <ProfilePage {...props} />;
}

export default ProfileRoute;
