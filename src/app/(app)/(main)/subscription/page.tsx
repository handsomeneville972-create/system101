import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { SubscriptionSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { getCachedPlanCatalog, getCachedSubscriptionSnapshot } from "@/lib/data/subscriptions";
import { getViewerEntitlements } from "@/lib/entitlements";
import { recurringConfigured, subscriptionGraceDays } from "@/lib/subscription-billing";
import type { SubscriptionPageData } from "@/lib/subscription-types";

const SubscriptionView = dynamic(
  () => import("@/components/subscription/SubscriptionView").then((mod) => mod.SubscriptionView),
  { loading: () => <SubscriptionSkeleton /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: "Subscription",
};

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/subscription");
  const [params, plans, entitlements, snapshot] = await Promise.all([
    searchParams,
    getCachedPlanCatalog(),
    getViewerEntitlements(user.id),
    getCachedSubscriptionSnapshot(user.id),
  ]);

  const data: SubscriptionPageData = {
    viewerId: user.id,
    plans,
    entitlements,
    subscription: entitlements.subscription,
    paymentMethod: snapshot.paymentMethod,
    invoices: snapshot.invoices,
    recurringConfigured: recurringConfigured(),
    graceDays: subscriptionGraceDays(),
  };

  return (
    <SubscriptionView
      initial={data}
      checkoutNotice={
        params.checkout === "success"
          ? "success"
          : params.checkout === "failed" || params.checkout === "error"
            ? "failed"
            : null
      }
    />
  );
}
