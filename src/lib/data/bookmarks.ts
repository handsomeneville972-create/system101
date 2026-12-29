import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { listAppsForViewer, type AppListItem } from "@/lib/data/apps";
import { listEbooks, type EbookListItem } from "@/lib/data/ebooks";

export type BookmarkSuggy = {
  id: string;
  title: string;
  body: string | null;
  groupName: string | null;
  createdAt: string;
};

export type BookmarkPost = {
  id: string;
  body: string;
  authorName: string;
  authorUsername: string | null;
  createdAt: string;
};

export type BookmarkFolder = { id: string; name: string };
export type ShelfCollection = {
  id: string;
  name: string;
  description: string | null;
  bookIds: string[];
};

export type BookmarksData = {
  apps: AppListItem[];
  suggys: BookmarkSuggy[];
  posts: BookmarkPost[];
  books: EbookListItem[];
  folders: BookmarkFolder[];
  folderMap: Record<string, string | null>;
  collections: ShelfCollection[];
};

function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist/i.test(error.message ?? "") ||
    /could not find the table/i.test(error.message ?? "")
  );
}

export async function listBookmarks(): Promise<BookmarksData> {
  const user = await getUser();
  if (!user)
    return {
      apps: [],
      suggys: [],
      posts: [],
      books: [],
      folders: [],
      folderMap: {},
      collections: [],
    };

  const sb = await supabaseServer();
  const [
    appsAll,
    suggySavesRes,
    postSavesRes,
    bookSavesRes,
    foldersRes,
    collectionsRes,
    appSavesRes,
  ] = await Promise.all([
    listAppsForViewer(),
    sb
      .from("suggy_saves")
      .select("suggy_id,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    sb
      .from("home_post_saves")
      .select("post_id,created_at,folder_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    sb
      .from("ebook_saves")
      .select("ebook_id,created_at,folder_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    sb
      .from("bookmark_folders")
      .select("id,name")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    sb
      .from("ebook_collections")
      .select("id,name,description")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    sb
      .from("app_saves")
      .select("app_id,folder_id")
      .eq("user_id", user.id),
  ]);
  const folders: BookmarkFolder[] = foldersRes.error
    ? []
    : (((foldersRes.data ?? []) as { id: string; name: string }[]).map((row) => ({
        id: row.id,
        name: row.name,
      })));
  const folderMap: Record<string, string | null> = {};
  for (const row of (appSavesRes.data ?? []) as { app_id: string; folder_id?: string | null }[]) {
    folderMap[`app:${row.app_id}`] = row.folder_id ?? null;
  }
  const collectionRows = collectionsRes.error
    ? []
    : ((collectionsRes.data ?? []) as {
        id: string;
        name: string;
        description: string | null;
      }[]);
  const collectionIds = collectionRows.map((row) => row.id);
  const { data: collectionItemRows } =
    collectionIds.length > 0
      ? await sb
          .from("ebook_collection_items")
          .select("collection_id,ebook_id")
          .in("collection_id", collectionIds)
      : { data: [] };
  const collectionItems = new Map<string, string[]>();
  for (const item of (collectionItemRows ?? []) as { collection_id: string; ebook_id: string }[]) {
    const list = collectionItems.get(item.collection_id) ?? [];
    list.push(item.ebook_id);
    collectionItems.set(item.collection_id, list);
  }
  const collections: ShelfCollection[] = collectionRows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    bookIds: collectionItems.get(row.id) ?? [],
  }));

  const apps = appsAll.filter((app) => app.saved);

  const suggySaveRows = suggySavesRes.error
    ? []
    : ((suggySavesRes.data ?? []) as { suggy_id: string; created_at: string }[]);
  const suggyIds = suggySaveRows.map((row) => row.suggy_id);
  let suggys: BookmarkSuggy[] = [];
  if (suggyIds.length > 0) {
    const [{ data: signalRows }, { data: groupRows }] = await Promise.all([
      sb
        .from("suggies")
        .select("id,title,description,group_id,created_at")
        .in("id", suggyIds),
      Promise.resolve({ data: [] as { id: string; name: string }[] }),
    ]);
    const groupIds = Array.from(
      new Set(((signalRows ?? []) as { group_id: string | null }[]).map((row) => row.group_id).filter(Boolean) as string[]),
    );
    const groupsRes =
      groupIds.length > 0
        ? await sb.from("groups").select("id,name").in("id", groupIds)
        : { data: groupRows };
    const groupNames = new Map(
      ((groupsRes.data ?? []) as { id: string; name: string }[]).map((group) => [group.id, group.name]),
    );
    const byId = new Map(
      ((signalRows ?? []) as { id: string; title: string; description: string | null; group_id: string | null; created_at: string }[]).map(
        (row) => [row.id, row],
      ),
    );
    suggys = suggySaveRows
      .map((save) => {
        const row = byId.get(save.suggy_id);
        if (!row) return null;
        return {
          id: row.id,
          title: row.title,
          body: row.description,
          groupName: row.group_id ? groupNames.get(row.group_id) ?? null : null,
          createdAt: row.created_at,
        };
      })
      .filter((item): item is BookmarkSuggy => item !== null);
  }

  const postSaveRows =
    postSavesRes.error || isMissingTable(postSavesRes.error)
      ? []
      : ((postSavesRes.data ?? []) as {
          post_id: string;
          created_at: string;
          folder_id?: string | null;
        }[]);
  for (const row of postSaveRows) folderMap[`post:${row.post_id}`] = row.folder_id ?? null;
  const postIds = postSaveRows.map((row) => row.post_id);
  let posts: BookmarkPost[] = [];
  if (postIds.length > 0) {
    const { data: postRows } = await sb
      .from("home_posts")
      .select("id,author_id,body,created_at")
      .in("id", postIds);
    const authorIds = Array.from(new Set(((postRows ?? []) as { author_id: string }[]).map((row) => row.author_id)));
    const { data: profileRows } = authorIds.length
      ? await sb.from("profiles").select("id,display_name,username").in("id", authorIds)
      : { data: [] };
    const authors = new Map(
      ((profileRows ?? []) as { id: string; display_name: string | null; username: string | null }[]).map((row) => [
        row.id,
        { name: row.display_name?.trim() || row.username || "Member", username: row.username },
      ]),
    );
    const byId = new Map(
      ((postRows ?? []) as { id: string; author_id: string; body: string; created_at: string }[]).map((row) => [row.id, row]),
    );
    posts = postSaveRows
      .map((save) => {
        const row = byId.get(save.post_id);
        if (!row) return null;
        const author = authors.get(row.author_id);
        return {
          id: row.id,
          body: row.body,
          authorName: author?.name ?? "Member",
          authorUsername: author?.username ?? null,
          createdAt: row.created_at,
        };
      })
      .filter((item): item is BookmarkPost => item !== null);
  }

  const bookSaveRows =
    bookSavesRes.error || isMissingTable(bookSavesRes.error)
      ? []
      : ((bookSavesRes.data ?? []) as {
          ebook_id: string;
          created_at: string;
          folder_id?: string | null;
        }[]);
  for (const row of bookSaveRows) folderMap[`book:${row.ebook_id}`] = row.folder_id ?? null;
  let books: EbookListItem[] = [];
  if (bookSaveRows.length > 0) {
    const all = await listEbooks("all", 250);
    const savedIds = new Set(bookSaveRows.map((row) => row.ebook_id));
    books = all.filter((book) => savedIds.has(book.id));
  }

  return { apps, suggys, posts, books, folders, folderMap, collections };
}
