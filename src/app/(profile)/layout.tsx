import { AppShell } from "@/components/shell/AppShell";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { DesktopProfileSidebar } from "@/components/profile/desktop/DesktopProfileSidebar";
import { DesktopProfileRightRail } from "@/components/profile/desktop/DesktopProfileRightRail";
import { ProfileChrome } from "@/components/profile/desktop/ProfileChrome";
import { getUser } from "@/lib/auth";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { viewerIdentity } from "@/lib/data/viewer";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { profileRailData } from "@/lib/data/profile-rail";

/**
 * A signed-in member sees a profile inside the app shell, so the sidebar stays
 * and no marketing navbar appears. Desktop profile routes use the flush
 * three-column profile shell; mobile keeps the existing app shell and dock.
 * Guests and crawlers get the public chrome.
 */
export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col bg-black">
        <MarketingHeader />
        <main className="flex-1">
          <div className="mx-auto w-full max-w-[860px]">{children}</div>
        </main>
        <MarketingFooter />
      </div>
    );
  }

  const [viewer, messages, notifications, accounts, rail] = await Promise.all([
    viewerIdentity(),
    unreadMessageCount(),
    unreadCount(),
    listAccountMenuOptions(user.id),
    profileRailData(),
  ]);

  const displayName =
    viewer?.name ||
    user.email?.split("@")[0] ||
    "Member";
  const handle =
    viewer?.handle ||
    `@${(user.email?.split("@")[0] ?? "member").toLowerCase()}`;

  return (
    <ProfileChrome
      createPostViewer={{
        id: user.id,
        name: displayName,
        handle,
        avatarUrl: viewer?.avatarUrl ?? null,
      }}
      mobile={
        <>
          <AppShell>{children}</AppShell>
          <MobileBottomNav
            userId={user.id}
            email={user.email}
            accounts={accounts}
            unreadMessages={messages}
            unreadNotifications={notifications}
            user={{
              name: displayName,
              handle,
              avatarUrl: viewer?.avatarUrl ?? null,
            }}
          />
        </>
      }
      desktop={
        <div className="dp-shell">
          <DesktopProfileSidebar
            user={{
              userId: user.id,
              name: displayName,
              handle,
              email: user.email,
              avatarUrl: viewer?.avatarUrl ?? null,
            }}
            accounts={accounts}
          />
          <div className="dp-middle">{children}</div>
          <DesktopProfileRightRail {...rail} />
        </div>
      }
    />
  );
}