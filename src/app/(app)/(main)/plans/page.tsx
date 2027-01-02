import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { PlansSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { getCachedPlanCatalog, getCachedSubscriptionSnapshot } from "@/lib/data/subscriptions";
import { getViewerEntitlements } from "@/lib/entitlements";
import { recurringConfigured, subscriptionGraceDays } from "@/lib/subscription-billing";
import type { SubscriptionPageData } from "@/lib/subscription-types";

const PlansView = dynamic(
  () => import("@/components/plans/PlansView").then((mod) => mod.PlansView),
  { loading: () => <PlansSkeleton /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: "Plans",
};

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/plans");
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
    <PlansView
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
