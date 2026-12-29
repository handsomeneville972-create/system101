import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CallProvider } from "@/components/calls/CallProvider";
import { CreatePostDialog } from "@/components/navigation/CreatePostDialog";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { DesktopSidebar } from "@/components/navigation/DesktopSidebar";
import { SidebarProvider } from "@/components/shell/sidebar-context";
import { ProfilePreviewProvider } from "@/components/social/ProfilePreviewProvider";
import { getProfile, getUser } from "@/lib/auth";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { signedAvatar } from "@/lib/data/profiles";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { getViewerEntitlements, maxPostLength } from "@/lib/entitlements";

export const instant = false;

function isPublicProfilePath(pathname: string) {
  return (
    pathname === "/profile" ||
    pathname.startsWith("/profile/") ||
    /^\/(?:@|%40)[^/]+\/?$/i.test(pathname)
  );
}

/**
 * Single persistent authenticated shell. Every signed-in route (main pages,
 * profile routes, settings) renders under this layout so the desktop sidebar
 * keeps its DOM node, dimensions and position across client-side navigation.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-ds-pathname") || "";
  const user = await getUser();

  if (!user) {
    // Public profile pages keep their guest marketing chrome in (profile)/layout.
    if (isPublicProfilePath(pathname)) return <>{children}</>;
    redirect(`/auth/sign-in?next=${encodeURIComponent(pathname || "/home")}`);
  }

  const [profile, messages, notifications, accounts, entitlements] = await Promise.all([
    getProfile(),
    unreadMessageCount(),
    unreadCount(),
    listAccountMenuOptions(user.id),
    getViewerEntitlements(user.id),
  ]);
  if (
    profile?.age_gate_required &&
    !profile.age_verified_at &&
    pathname !== "/onboarding" &&
    !isPublicProfilePath(pathname)
  ) {
    redirect("/onboarding?age=1");
  }
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);
  const displayName =
    profile?.display_name?.trim() ||
    profile?.username ||
    user.email?.split("@")[0] ||
    "Member";
  const handle = profile?.username
    ? `@${profile.username}`
    : `@${(user.email?.split("@")[0] ?? "member").toLowerCase()}`;

  return (
    <ProfilePreviewProvider>
    <SidebarProvider>
      <CallProvider
        viewer={{
          id: user.id,
          name: displayName,
          avatarUrl,
        }}
      >
        <div className="app-frame">
          <DesktopSidebar
            userId={user.id}
            email={user.email}
            accounts={accounts}
            user={{
              name: displayName,
              handle,
              avatarUrl,
            }}
            unreadMessages={messages}
            unreadNotifications={notifications}
          />
          <div className="app-main">{children}</div>
        </div>
        <MobileBottomNav
          userId={user.id}
          email={user.email}
          accounts={accounts}
          user={{
            name: displayName,
            handle,
            avatarUrl,
          }}
          unreadMessages={messages}
          unreadNotifications={notifications}
        />
        <CreatePostDialog
          canSchedule={Boolean(entitlements.values.scheduled_posts)}
          maxLength={maxPostLength(entitlements)}
          viewer={{
            id: user.id,
            name: displayName,
            handle,
            avatarUrl,
          }}
        />
      </CallProvider>
    </SidebarProvider>
    </ProfilePreviewProvider>
  );
}
