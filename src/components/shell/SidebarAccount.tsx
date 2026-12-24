import Link from "next/link";
import { BarChart3, LogIn, LogOut, Settings, UserPlus } from "lucide-react";
import { getProfile, getUser } from "@/lib/auth";
import { signedAvatar } from "@/lib/data/profiles";
import { Avatar } from "@/components/ui/avatar";
import { SignOutButton } from "@/components/SignOutButton";
import { profileHref } from "@/lib/urls";

const ROW =
  "sidebar-account-row flex h-10 w-full items-center gap-3 overflow-hidden rounded-lg px-2.5 text-sm text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";
const LABEL = "sidebar-account-label truncate";
const ICON = "h-[18px] w-[18px] shrink-0";

export async function SidebarAccount() {
  const user = await getUser();

  if (!user) {
    return (
      <div className="space-y-0.5">
        <Link href="/auth/sign-in" className={ROW}>
          <LogIn className={ICON} aria-hidden />
          <span className={LABEL}>Sign in</span>
        </Link>
        <Link href="/auth/sign-up" className={ROW}>
          <UserPlus className={ICON} aria-hidden />
          <span className={LABEL}>Sign up</span>
        </Link>
      </div>
    );
  }

  const profile = await getProfile();
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "You";
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);

  return (
    <div className="space-y-0.5">
      <Link
        href={profileHref(profile?.username, user.id) ?? "/settings"}
        className={ROW}
        title={name}
      >
        <Avatar name={name} src={avatarUrl} alt="" size="xs" />
        <span className={LABEL}>{name}</span>
      </Link>
      <Link href="/dashboard" className={ROW} title="Dashboard">
        <BarChart3 className={ICON} aria-hidden />
        <span className={LABEL}>Dashboard</span>
      </Link>
      <Link href="/settings" className={ROW} title="Settings">
        <Settings className={ICON} aria-hidden />
        <span className={LABEL}>Settings</span>
      </Link>
      <SignOutButton className={ROW}>
        <LogOut className={ICON} aria-hidden />
        <span className={LABEL}>Sign out</span>
      </SignOutButton>
    </div>
  );
}
