"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { getViewerEntitlements } from "@/lib/entitlements";

export type CollectionResult = { ok: boolean; error?: string; id?: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function requireShelfAccess(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const ent = await getViewerEntitlements(user.id);
  if (!ent.values.shelf_collections) {
    return { ok: false, error: "Shelf collections require Pro." };
  }
  return { ok: true, userId: user.id };
}

export async function createShelfCollection(
  name: string,
  description?: string,
): Promise<CollectionResult> {
  const gate = await requireShelfAccess();
  if (!gate.ok) return gate;
  const clean = String(name ?? "").trim().slice(0, 80);
  if (!clean) return { ok: false, error: "Name your collection." };
  const desc = String(description ?? "").trim().slice(0, 300) || null;
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("ebook_collections")
    .insert({ user_id: gate.userId, name: clean, description: desc })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Could not create that collection." };
  revalidatePath("/bookmarks");
  return { ok: true, id: data.id as string };
}

export async function deleteShelfCollection(id: string): Promise<CollectionResult> {
  const gate = await requireShelfAccess();
  if (!gate.ok) return gate;
  if (!UUID_RE.test(id)) return { ok: false, error: "Collection not found." };
  const sb = await supabaseServer();
  const { error } = await sb
    .from("ebook_collections")
    .delete()
    .eq("id", id)
    .eq("user_id", gate.userId);
  if (error) return { ok: false, error: "Could not delete that collection." };
  revalidatePath("/bookmarks");
  return { ok: true };
}

export async function setShelfCollectionBook(input: {
  collectionId: string;
  ebookId: string;
  include: boolean;
}): Promise<CollectionResult> {
  const gate = await requireShelfAccess();
  if (!gate.ok) return gate;
  if (!UUID_RE.test(input.collectionId) || !UUID_RE.test(input.ebookId)) {
    return { ok: false, error: "Collection or book not found." };
  }
  const sb = await supabaseServer();
  const { data: collection } = await sb
    .from("ebook_collections")
    .select("id")
    .eq("id", input.collectionId)
    .eq("user_id", gate.userId)
    .maybeSingle();
  if (!collection) return { ok: false, error: "Collection not found." };
  const result = input.include
    ? await sb
        .from("ebook_collection_items")
        .upsert(
          { collection_id: input.collectionId, ebook_id: input.ebookId },
          { onConflict: "collection_id,ebook_id", ignoreDuplicates: true },
        )
    : await sb
        .from("ebook_collection_items")
        .delete()
        .eq("collection_id", input.collectionId)
        .eq("ebook_id", input.ebookId);
  if (result.error) return { ok: false, error: "Could not update that collection." };
  revalidatePath("/bookmarks");
  return { ok: true };
}
