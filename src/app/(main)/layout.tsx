import { redirect } from "next/navigation";
import { EbookRightRail } from "@/components/ebooku/EbookRightRail";
import { CallProvider } from "@/components/calls/CallProvider";
import { CreatePostDialog } from "@/components/navigation/CreatePostDialog";
import { DesktopSidebar } from "@/components/navigation/DesktopSidebar";
import { MainColumn, RightRailSlot } from "@/components/navigation/MainColumn";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import {
  RightRail,
  type RightRailApp,
  type RightRailGroup,
  type RightRailPerson,
  type RightRailSignal,
} from "@/components/navigation/RightRail";
import { SidebarProvider } from "@/components/shell/sidebar-context";
import { WorkspaceFrame } from "@/components/shell/WorkspaceFrame";
import { getProfile, getUser } from "@/lib/auth";
import { listApps } from "@/lib/data/apps";
import { ebookLibraryViewer, listEbooks } from "@/lib/data/ebooks";
import { unreadMessageCount } from "@/lib/data/messages";
import { collectEbookTags } from "@/lib/ebooku";
import { networkPeople } from "@/lib/data/network";
import { unreadCount } from "@/lib/data/notifications";
import { signedAvatar } from "@/lib/data/profiles";
import { publishedFeed } from "@/lib/data/suggy";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { supabaseServer } from "@/lib/supabase-server";

export const instant = false;

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const sb = await supabaseServer();
  const [
    profile,
    messages,
    notifications,
    network,
    groupsResult,
    apps,
    signals,
    ebooks,
    ebookViewer,
    accounts,
  ] = await Promise.all([
    getProfile(),
    unreadMessageCount(),
    unreadCount(),
    networkPeople(),
    sb
      .from("groups")
      .select("id,slug,name,group_members(count)")
      .order("active", { ascending: false })
      .order("name", { ascending: true })
      .limit(4),
    listApps(4),
    publishedFeed(4),
    listEbooks("all", 60),
    ebookLibraryViewer(),
    listAccountMenuOptions(user.id),
  ]);
  const ebookTags = collectEbookTags(ebooks);

  const resolvedAvatar = await signedAvatar(profile?.avatar_url ?? null);

  const displayName =
    profile?.display_name?.trim() ||
    profile?.username ||
    user.email?.split("@")[0] ||
    "Member";
  const handle = profile?.username
    ? `@${profile.username}`
    : `@${(user.email?.split("@")[0] ?? "member").toLowerCase()}`;

  const groups: RightRailGroup[] = (
    (groupsResult.data ?? []) as {
      id: string;
      name: string;
      slug: string;
      group_members?: { count?: number | string }[];
    }[]
  ).map((group) => ({
    id: group.id,
    name: group.name,
    slug: group.slug,
    members: Number(group.group_members?.[0]?.count ?? 0),
  }));

  const railSignals: RightRailSignal[] = signals.map((signal) => ({
    id: signal.id,
    title: signal.title,
    group: signal.group_name ?? "",
    votes: signal.ups + signal.downs,
  }));

  const railApps: RightRailApp[] = apps.map((app) => ({
    id: app.id,
    title: app.title,
    tagline: app.tagline,
    slug: app.slug,
  }));

  const connections: RightRailPerson[] = network.connections.slice(0, 4).map((person) => ({
    id: person.id,
    name: person.name,
    username: person.username,
    avatarUrl: person.avatarUrl,
  }));

  const people: RightRailPerson[] = network.suggestions.slice(0, 4).map((person) => ({
    id: person.id,
    name: person.name,
    username: person.username,
    avatarUrl: person.avatarUrl,
  }));

  return (
    <SidebarProvider>
      <CallProvider
        viewer={{
          id: user.id,
          name: displayName,
          avatarUrl: resolvedAvatar,
        }}
      >
      <div className="min-h-screen w-full overflow-x-clip bg-black text-zinc-50 md:pl-[248px]">
        <WorkspaceFrame>
          <DesktopSidebar
            userId={user.id}
            email={user.email}
            accounts={accounts}
            user={{
              name: displayName,
              handle,
              avatarUrl: resolvedAvatar,
            }}
            unreadMessages={messages}
            unreadNotifications={notifications}
          />
          <MainColumn>{children}</MainColumn>
          <RightRailSlot
            ebooku={
              <EbookRightRail
                books={ebooks}
                tags={ebookTags}
                viewer={ebookViewer}
              />
            }
          >
            <RightRail
              groups={groups}
              signals={railSignals}
              apps={railApps}
              connections={connections}
              people={people}
            />
          </RightRailSlot>
        </WorkspaceFrame>
      </div>
      <MobileBottomNav
        userId={user.id}
        email={user.email}
        accounts={accounts}
        user={{
          name: displayName,
          handle,
          avatarUrl: resolvedAvatar,
        }}
        unreadMessages={messages}
        unreadNotifications={notifications}
      />
      <CreatePostDialog
        viewer={{
          id: user.id,
          name: displayName,
          handle,
          avatarUrl: resolvedAvatar,
        }}
      />
      </CallProvider>
    </SidebarProvider>
  );
}
