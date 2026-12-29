import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";

export const instant = false;

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(`/apps/publish/edit/${id}`)}`);
  const sb = await supabaseServer();
  const { data: app } = await sb
    .from("apps")
    .select("id,slug,status,uploader_id")
    .eq("id", id)
    .maybeSingle();
  if (!app || app.uploader_id !== user.id) notFound();
  if (app.status === "unpaid") redirect(`/apps/publish/edit/${id}`);
  redirect(`/apps/${app.slug ?? app.id}`);
}
