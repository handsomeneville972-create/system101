export function profileName(profile: {
  display_name: string | null;
  username: string;
}) {
  return profile.display_name ?? (profile.username ? `@${profile.username}` : "Member");
}
