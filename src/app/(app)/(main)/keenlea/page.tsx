import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { KeenleaWorkspace } from "@/components/keenlea/KeenleaWorkspace";
import { pageMetadata } from "@/lib/seo";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Keenlea",
  description:
    "Keenlea is the local-first assistant inside De'System. Run small local models on your device with no external AI inference.",
  path: "/keenlea",
});

export default async function KeenleaPage() {
  await connection();
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/keenlea");
  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/keenlea");
  return (
    <KeenleaWorkspace
      viewer={{
        id: viewer.id,
        name: viewer.name,
        avatarUrl: viewer.avatarUrl,
      }}
    />
  );
}
