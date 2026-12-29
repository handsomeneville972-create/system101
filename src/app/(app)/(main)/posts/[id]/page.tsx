import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { getPostConversation } from "@/lib/data/home-posts";
import { PostConversation } from "@/components/social/PostConversation";
import { isUuid } from "@/lib/urls";

export const instant = false;

export const metadata: Metadata = {
  title: "Post",
};

type PostDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reply?: string; compose?: string }>;
};

export default async function PostDetailPage({
  params,
  searchParams,
}: PostDetailPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await getUser();
  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/posts/${id}`)}`);
  }
  const viewer = await viewerIdentity();
  if (!viewer) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(`/posts/${id}`)}`);
  }
  if (!isUuid(id)) notFound();

  const focusReplyId =
    query.reply && isUuid(query.reply) ? query.reply : null;
  const data = await getPostConversation(id, focusReplyId);
  if (!data) notFound();

  const effectiveFocusId = data.focalReply?.id ?? null;
  return (
    <PostConversation
      key={`${id}:${effectiveFocusId ?? "root"}`}
      initialData={data}
      viewer={{
        id: viewer.id,
        name: viewer.name,
        username: viewer.username || null,
        avatarUrl: viewer.avatarUrl,
      }}
      postId={id}
      autoFocusComposer={query.compose === "1" || query.compose === "true"}
    />
  );
}
