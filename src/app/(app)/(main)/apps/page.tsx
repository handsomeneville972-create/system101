import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { after, connection } from "next/server";
import { getUser } from "@/lib/auth";
import { listAppsForViewer, listMyApps } from "@/lib/data/apps";
import { listActiveCampaigns, listMyCampaigns } from "@/lib/data/app-ads";
import { ensureFreshGithubCaches } from "@/lib/apps-github";
import { AppsDirectory, type AppsTab } from "@/components/apps/AppsDirectory";
import { pageMetadata } from "@/lib/seo";
import { getViewerEntitlements } from "@/lib/entitlements";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Apps",
  description:
    "Find apps from your network, or alternatives to the tools you are leaving. Submit your own app and advertise to builders.",
  path: "/apps",
});

const TABS = new Set<AppsTab>([
  "discover",
  "alternatives",
  "categories",
  "collections",
  "myapps",
  "submit",
  "advertise",
]);

export default async function AppsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/apps");

  const query = await searchParams;
  const rawTab = typeof query.tab === "string" ? query.tab : "";
  const initialTab: AppsTab = TABS.has(rawTab as AppsTab) ? (rawTab as AppsTab) : "discover";
  const initialQuery = typeof query.q === "string" ? query.q : "";
  const initialAlt = typeof query.alt === "string" ? query.alt : "";

  const [apps, myApps, campaigns, activeCampaigns, entitlements] = await Promise.all([
    listAppsForViewer(),
    listMyApps(),
    listMyCampaigns(),
    listActiveCampaigns(),
    getViewerEntitlements(user.id),
  ]);
  const visibleCampaigns = entitlements.values.ad_free ? [] : activeCampaigns;

  after(async () => {
    await ensureFreshGithubCaches();
  });

  const feeCents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  const feeLabel = `$${(feeCents / 100).toFixed(2)}`;

  return (
    <AppsDirectory
      apps={apps}
      myApps={myApps}
      campaigns={campaigns}
      activeCampaigns={visibleCampaigns}
      // Server-side daily rotation seed for weighted sponsored slots.
      // eslint-disable-next-line react-hooks/purity
      adSeed={Math.floor(Date.now() / 86_400_000)}
      feeLabel={feeLabel}
      initialTab={initialTab}
      initialQuery={initialQuery}
      initialAlt={initialAlt}
    />
  );
}
