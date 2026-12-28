import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import {
  getUserPreferences,
  listPaymentHistory,
  listPaymentMethods,
} from "@/lib/data/settings";
import {
  payoutAccount,
  payoutMinimumCents,
  sellerEarnings,
} from "@/lib/data/earnings";
import { listMyCampaigns } from "@/lib/data/app-ads";
import { readPaymentConfig } from "@/lib/paystack";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { SettingsRoute } from "@/sections/settings/SettingsRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings",
};

function cardSetupAmount() {
  try {
    return readPaymentConfig().cardSetupAmountCents;
  } catch {
    return 200;
  }
}

export default async function SettingsRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/settings");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/settings");

  const [
    messages,
    notifications,
    accounts,
    preferences,
    paymentMethods,
    payments,
    account,
    earnings,
    campaigns,
    appsCount,
  ] = await Promise.all([
    unreadMessageCount(),
    unreadCount(),
    listAccountMenuOptions(user.id),
    getUserPreferences(user.id),
    listPaymentMethods(user.id),
    listPaymentHistory(user.id),
    payoutAccount(),
    sellerEarnings(),
    listMyCampaigns(),
    supabaseAdmin()
      .from("apps")
      .select("id", { count: "exact", head: true })
      .eq("uploader_id", user.id),
  ]);

  return (
    <SettingsRoute
      myAppsCount={appsCount.count ?? 0}
      userId={user.id}
      accounts={accounts}
      badges={{ messages, notifications }}
      preferences={preferences}
      paymentMethods={paymentMethods}
      payments={payments}
      cardSetupAmountCents={cardSetupAmount()}
      payoutAccount={account}
      earnings={earnings}
      minimumCents={payoutMinimumCents()}
      campaigns={campaigns}
      viewer={{
        id: viewer.id,
        email: viewer.email,
        name: viewer.name,
        username: viewer.username,
        handle: viewer.handle,
        avatarUrl: viewer.avatarUrl,
        bannerUrl: viewer.bannerUrl,
        bio: viewer.bio,
        category: viewer.category,
        genderDisplay: viewer.genderDisplay,
      }}
    />
  );
}
