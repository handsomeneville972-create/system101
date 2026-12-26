import { redirect } from "next/navigation";

export const instant = false;

/** Group chats live inside the /groups split workspace, never the Messages inbox. */
export default async function LegacyGroupChatPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/groups?group=${encodeURIComponent(slug)}`);
}
