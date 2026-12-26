"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import {
  clearActiveAuthCookies,
  clearSavedAccountRecords,
} from "@/lib/account-switcher";
import { actionRateLimit } from "@/lib/action-limit";
import { TAGS } from "@/lib/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";

export type DeleteAccountResult = { ok: boolean; error?: string };

const OWN_FOLDER_BUCKETS = [
  "avatars",
  "post-media",
  "app-icons",
  "app-screenshots",
  "ebook-files",
  "ebook-covers",
  "course-files",
] as const;

async function removeOwnFolder(bucket: string, userId: string) {
  const admin = supabaseAdmin();
  const { data } = await admin.storage.from(bucket).list(userId, { limit: 1000 });
  const paths = (data ?? [])
    .filter((entry) => entry.name)
    .map((entry) => `${userId}/${entry.name}`);
  if (paths.length > 0) {
    await admin.storage.from(bucket).remove(paths).catch(() => {});
  }
}

/**
 * Chat attachments live under <conversation-id>/<user-id>/<file>. Walk each
 * top-level conversation folder and remove the departing member's folder.
 */
async function removeChatAttachments(userId: string) {
  const admin = supabaseAdmin();
  const { data: conversations } = await admin.storage.from("chat").list("", {
    limit: 1000,
  });
  for (const conversation of conversations ?? []) {
    if (!conversation.name) continue;
    const folder = `${conversation.name}/${userId}`;
    const { data } = await admin.storage.from("chat").list(folder, { limit: 1000 });
    const paths = (data ?? [])
      .filter((entry) => entry.name)
      .map((entry) => `${folder}/${entry.name}`);
    if (paths.length > 0) {
      await admin.storage.from("chat").remove(paths).catch(() => {});
    }
  }
}

async function cleanupUserFiles(userId: string) {
  await Promise.all([
    ...OWN_FOLDER_BUCKETS.map((bucket) => removeOwnFolder(bucket, userId)),
    removeChatAttachments(userId),
  ]);
}

export async function deleteAccount(): Promise<DeleteAccountResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const limited = await actionRateLimit("account.delete", user.id, {
    limit: 3,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const admin = supabaseAdmin();

  // Hand every led group to its most active member (or delete empty groups)
  // in one transaction before the profile is removed.
  const { error: handoffError } = await admin.rpc("prepare_account_deletion", {
    p_old_leader: user.id,
  });
  if (handoffError) {
    return { ok: false, error: "Could not hand off your groups. Try again." };
  }

  // Remove owned listings before their storage files so nothing is left
  // pointing at a deleted object.
  await Promise.all([
    admin.from("apps").delete().eq("uploader_id", user.id),
    admin.from("ebooks").delete().eq("uploader_id", user.id),
    admin.from("courses").delete().eq("creator_id", user.id),
  ]);

  await cleanupUserFiles(user.id).catch(() => {});

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return { ok: false, error: "Could not delete your account. Try again." };
  }

  await clearActiveAuthCookies();
  await clearSavedAccountRecords();

  updateTag(TAGS.groups);
  updateTag(TAGS.profiles);
  updateTag(TAGS.avatars);
  updateTag(TAGS.postMedia);
  updateTag(TAGS.ebooks);
  revalidatePath("/", "layout");
  redirect("/?account=deleted");
}
