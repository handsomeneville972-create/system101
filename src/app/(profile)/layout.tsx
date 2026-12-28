import { AppShell } from "@/components/shell/AppShell";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { getUser } from "@/lib/auth";

/**
 * A signed-in member sees a profile inside the app shell, so the sidebar stays
 * and no marketing navbar appears. Guests and crawlers get the public chrome.
 */
export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (user) {
    return (
      <>
        <AppShell>{children}</AppShell>
        <MobileBottomNav />
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-black">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}
