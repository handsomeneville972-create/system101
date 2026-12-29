import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { SignalDetailClient } from "@/components/signals/SignalDetailClient";
import { getSuggySignalById, suggyViewerProfile } from "@/lib/data/suggy";
import { getUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { isUuid } from "@/lib/urls";

export const instant = false;

type SignalDetailPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: SignalDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const signal = isUuid(id) ? await getSuggySignalById(id) : null;
  if (!signal) {
    return pageMetadata({
      title: "Signal",
      description: "A passed signal from a De'System group.",
      path: `/suggy/${id}`,
    });
  }
  const excerpt = signal.body.replace(/\s+/g, " ").trim().slice(0, 150);
  return pageMetadata({
    title: signal.title,
    description:
      excerpt || `${signal.title} — passed by ${signal.group.name} on Signals.`,
    path: `/suggy/${signal.id}`,
  });
}

async function loadSignalPage(id: string) {
  await connection();
  const [user, viewer] = await Promise.all([getUser(), suggyViewerProfile()]);
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/suggy/${id}`)}`);
  }
  if (!isUuid(id)) notFound();
  const signal = await getSuggySignalById(id);
  if (!signal) notFound();
  return { signal, viewer, now: Date.now() };
}

export default async function SignalDetailPage({ params }: SignalDetailPageProps) {
  const { id } = await params;
  const { signal, viewer, now } = await loadSignalPage(id);

  return (
    <SignalDetailClient
      initialSignal={signal}
      viewer={viewer}
      now={now}
    />
  );
}
