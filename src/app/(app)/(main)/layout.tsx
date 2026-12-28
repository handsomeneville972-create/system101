import { redirect } from "next/navigation";
import { EbookRightRail } from "@/components/ebooku/EbookRightRail";
import { MainColumn, RightRailSlot } from "@/components/navigation/MainColumn";
import {
  RightRail,
  type RightRailApp,
  type RightRailGroup,
  type RightRailPerson,
  type RightRailSignal,
} from "@/components/navigation/RightRail";
import { WorkspaceFrame } from "@/components/shell/WorkspaceFrame";
import { getUser } from "@/lib/auth";
import { listApps } from "@/lib/data/apps";
import { ebookLibraryViewer, listEbooks } from "@/lib/data/ebooks";
import { collectEbookTags } from "@/lib/ebooku";
import { networkPeople } from "@/lib/data/network";
import { publishedFeed } from "@/lib/data/suggy";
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
    network,
    groupsResult,
    apps,
    signals,
    ebooks,
    ebookViewer,
  ] = await Promise.all([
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
  ]);
  const ebookTags = collectEbookTags(ebooks);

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
    <div className="min-h-screen w-full overflow-x-clip bg-black text-zinc-50">
      <WorkspaceFrame>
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
  );
}
