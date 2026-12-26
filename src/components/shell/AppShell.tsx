import { Suspense } from "react";
import { connection } from "next/server";
import { AppContent } from "@/components/shell/AppContent";
import { AppHeader } from "@/components/shell/AppHeader";
import { AppSidebar } from "@/components/shell/AppSidebar";
import { SidebarProvider } from "@/components/shell/sidebar-context";
import { getProfile, getUser } from "@/lib/auth";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { profileHref } from "@/lib/urls";

async function SidebarWithData() {
  await connection();
  const user = await getUser();
  if (!user) {
    return (
      <AppSidebar
        profileHref="/auth/sign-in"
        unreadMessages={0}
        unreadNotifications={0}
        signedIn={false}
      />
    );
  }
  const [profile, messages, notifications] = await Promise.all([
    getProfile(),
    unreadMessageCount(),
    unreadCount(),
  ]);
  return (
    <AppSidebar
      profileHref={profileHref(profile?.username, user.id) ?? "/settings"}
      userId={user.id}
      unreadMessages={messages}
      unreadNotifications={notifications}
      signedIn
    />
  );
}

/**
 * The signed-in shell: fixed sidebar, mobile header and the scrolling main
 * column. Shared so routes outside the main app group can keep the sidebar.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <Suspense
        fallback={
          <AppSidebar
            profileHref="/settings"
            unreadMessages={0}
            unreadNotifications={0}
            signedIn
          />
        }
      >
        <SidebarWithData />
      </Suspense>
      <AppContent>
        <AppHeader />
        <main className="flex-1">{children}</main>
      </AppContent>
    </SidebarProvider>
  );
}
