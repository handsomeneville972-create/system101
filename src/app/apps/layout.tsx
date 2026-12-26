import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { getUser } from "@/lib/auth";

/** Apps is a signed-in surface using the persistent app sidebar shell. */
export default async function AppsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/apps");
  return <AppShell>{children}</AppShell>;
}
