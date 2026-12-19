import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { AppShell } from "@/components/shell/AppShell";
import { getUser } from "@/lib/auth";

/**
 * The directory stays a public marketing page for visitors. Signed-in members
 * get the app shell instead, so opening Apps from the sidebar keeps the
 * sidebar on screen.
 */
export default async function AppsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();

  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col bg-black">
        <MarketingHeader />
        <main className="flex-1">{children}</main>
        <MarketingFooter />
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
