import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { DesktopProfileRightRail } from "@/components/profile/desktop/DesktopProfileRightRail";
import { ProfileChrome } from "@/components/profile/desktop/ProfileChrome";
import { getUser } from "@/lib/auth";
import { profileRailData } from "@/lib/data/profile-rail";

/**
 * Signed-in profile routes render inside the persistent app shell from
 * (app)/layout. Desktop profile content keeps its middle + right rail columns;
 * mobile profile content has its own phone layout under the shared mobile dock.
 * Guests and crawlers get the public marketing chrome.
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

  const rail = await profileRailData();

  return (
    <ProfileChrome
      mobile={children}
      desktop={
        <div className="dp-shell">
          <div className="dp-middle">{children}</div>
          <DesktopProfileRightRail {...rail} />
        </div>
      }
    />
  );
}
