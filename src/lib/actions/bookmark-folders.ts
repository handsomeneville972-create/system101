"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { getViewerEntitlements } from "@/lib/entitlements";

export type FolderResult = { ok: boolean; error?: string; id?: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{8}-[0-9a-f]{12}$/i;

async function requireFolderAccess(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const ent = await getViewerEntitlements(user.id);
  if (!ent.values.bookmark_folders) {
    return { ok: false, error: "Bookmark folders require Pro." };
  }
  return { ok: true, userId: user.id };
}

export async function createBookmarkFolder(name: string): Promise<FolderResult> {
  const gate = await requireFolderAccess();
  if (!gate.ok) return gate;
  const clean = String(name ?? "").trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Name your folder." };
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("bookmark_folders")
    .insert({ user_id: gate.userId, name: clean })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Could not create that folder." };
  revalidatePath("/bookmarks");
  return { ok: true, id: data.id as string };
}

export async function renameBookmarkFolder(
  id: string,
  name: string,
): Promise<FolderResult> {
  const gate = await requireFolderAccess();
  if (!gate.ok) return gate;
  if (!UUID_RE.test(id)) return { ok: false, error: "Folder not found." };
  const clean = String(name ?? "").trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Name your folder." };
  const sb = await supabaseServer();
  const { error } = await sb
    .from("bookmark_folders")
    .update({ name: clean, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", gate.userId);
  if (error) return { ok: false, error: "Could not rename that folder." };
  revalidatePath("/bookmarks");
  return { ok: true };
}

export async function deleteBookmarkFolder(id: string): Promise<FolderResult> {
  const gate = await requireFolderAccess();
  if (!gate.ok) return gate;
  if (!UUID_RE.test(id)) return { ok: false, error: "Folder not found." };
  const sb = await supabaseServer();
  const { error } = await sb
    .from("bookmark_folders")
    .delete()
    .eq("id", id)
    .eq("user_id", gate.userId);
  if (error) return { ok: false, error: "Could not delete that folder." };
  revalidatePath("/bookmarks");
  return { ok: true };
}

export async function setSavedItemFolder(input: {
  kind: "post" | "app" | "book";
  itemId: string;
  folderId: string | null;
}): Promise<FolderResult> {
  const gate = await requireFolderAccess();
  if (!gate.ok) return gate;
  const { kind, itemId } = input;
  if (!UUID_RE.test(itemId)) return { ok: false, error: "Saved item not found." };
  const folderId = input.folderId && UUID_RE.test(input.folderId) ? input.folderId : null;
  const sb = await supabaseServer();
  if (folderId) {
    const { data: folder } = await sb
      .from("bookmark_folders")
      .select("id")
      .eq("id", folderId)
      .eq("user_id", gate.userId)
      .maybeSingle();
    if (!folder) return { ok: false, error: "Folder not found." };
  }
  const table =
    kind === "post" ? "home_post_saves" : kind === "app" ? "app_saves" : "ebook_saves";
  const column = kind === "post" ? "post_id" : kind === "app" ? "app_id" : "ebook_id";
  const { error } = await sb
    .from(table)
    .update({ folder_id: folderId })
    .eq(column, itemId)
    .eq("user_id", gate.userId);
  if (error) return { ok: false, error: "Could not update that bookmark." };
  revalidatePath("/bookmarks");
  return { ok: true };
}
