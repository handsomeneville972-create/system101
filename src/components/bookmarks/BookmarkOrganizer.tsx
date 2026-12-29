"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Plus, Trash2 } from "lucide-react";
import {
  createBookmarkFolder,
  deleteBookmarkFolder,
  setSavedItemFolder,
} from "@/lib/actions/bookmark-folders";
import {
  createShelfCollection,
  deleteShelfCollection,
  setShelfCollectionBook,
} from "@/lib/actions/shelf-collections";
import type { BookmarkFolder, ShelfCollection } from "@/lib/data/bookmarks";

export function BookmarkFoldersPanel({
  folders,
  canUseFolders,
}: {
  folders: BookmarkFolder[];
  canUseFolders: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (busy || !name.trim()) return;
    setBusy(true);
    setError(null);
    const result = await createBookmarkFolder(name);
    if (!result.ok) setError(result.error ?? "Could not create that folder.");
    else {
      setName("");
      router.refresh();
    }
    setBusy(false);
  };

  const remove = async (id: string) => {
    if (busy) return;
    setBusy(true);
    const result = await deleteBookmarkFolder(id);
    if (!result.ok) setError(result.error ?? "Could not delete that folder.");
    else router.refresh();
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
      <div className="flex items-center gap-2 text-[14px] font-bold text-white">
        <FolderPlus size={16} aria-hidden /> Folders
        {!canUseFolders ? (
          <span className="ml-auto text-[11px] font-semibold text-amber-300">Pro</span>
        ) : null}
      </div>
      {canUseFolders ? (
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New folder name"
            aria-label="New folder name"
            maxLength={60}
            className="min-h-[38px] min-w-0 flex-1 rounded-full border border-white/12 bg-black px-3.5 text-[12.5px] text-white outline-none focus:border-white/30"
          />
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() => void create()}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-white px-3.5 text-[12px] font-extrabold text-zinc-950 disabled:opacity-50"
          >
            <Plus size={13} aria-hidden /> Add
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-neutral-500">
          Organise saved items into folders with Pro.
        </p>
      )}
      {error ? <p className="mt-2 text-[12px] text-red-300">{error}</p> : null}
      {folders.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {folders.map((folder) => (
            <span
              key={folder.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] font-semibold text-zinc-200"
            >
              {folder.name}
              <button
                type="button"
                aria-label={`Delete folder ${folder.name}`}
                disabled={busy}
                onClick={() => void remove(folder.id)}
                className="rounded-full p-0.5 text-zinc-500 hover:text-red-300"
              >
                <Trash2 size={12} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

export function BookmarkFolderSelect({
  kind,
  itemId,
  folders,
  current,
  disabled,
}: {
  kind: "post" | "app" | "book";
  itemId: string;
  folders: BookmarkFolder[];
  current: string | null;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  if (disabled) return null;
  const change = async (next: string) => {
    setValue(next);
    setBusy(true);
    const result = await setSavedItemFolder({
      kind,
      itemId,
      folderId: next || null,
    });
    setBusy(false);
    if (result.ok) router.refresh();
  };
  return (
    <select
      aria-label="Folder"
      value={value}
      disabled={busy}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => void change(event.target.value)}
      className="max-w-[130px] rounded-full border border-white/12 bg-black px-2.5 py-1 text-[11px] text-zinc-200 outline-none"
    >
      <option value="">No folder</option>
      {folders.map((folder) => (
        <option key={folder.id} value={folder.id}>
          {folder.name}
        </option>
      ))}
    </select>
  );
}

export function ShelfCollectionsPanel({
  collections,
  canUseCollections,
  savedBooks,
}: {
  collections: ShelfCollection[];
  canUseCollections: boolean;
  savedBooks: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (busy || !name.trim()) return;
    setBusy(true);
    setError(null);
    const result = await createShelfCollection(name);
    if (!result.ok) setError(result.error ?? "Could not create that collection.");
    else {
      setName("");
      router.refresh();
    }
    setBusy(false);
  };

  const remove = async (id: string) => {
    if (busy) return;
    setBusy(true);
    const result = await deleteShelfCollection(id);
    if (!result.ok) setError(result.error ?? "Could not delete that collection.");
    else router.refresh();
    setBusy(false);
  };

  const toggleBook = async (collectionId: string, ebookId: string, include: boolean) => {
    if (busy) return;
    setBusy(true);
    const result = await setShelfCollectionBook({ collectionId, ebookId, include });
    if (!result.ok) setError(result.error ?? "Could not update that collection.");
    else router.refresh();
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-4">
      <div className="flex items-center gap-2 text-[14px] font-bold text-white">
        <FolderPlus size={16} aria-hidden /> Shelf collections
        {!canUseCollections ? (
          <span className="ml-auto text-[11px] font-semibold text-amber-300">Pro</span>
        ) : null}
      </div>
      {canUseCollections ? (
        <div className="mt-3 flex gap-2">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New collection name"
            aria-label="New collection name"
            maxLength={80}
            className="min-h-[38px] min-w-0 flex-1 rounded-full border border-white/12 bg-black px-3.5 text-[12.5px] text-white outline-none focus:border-white/30"
          />
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() => void create()}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-white px-3.5 text-[12px] font-extrabold text-zinc-950 disabled:opacity-50"
          >
            <Plus size={13} aria-hidden /> Add
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-neutral-500">
          Group books on your Shelf into collections with Pro.
        </p>
      )}
      {error ? <p className="mt-2 text-[12px] text-red-300">{error}</p> : null}
      {collections.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {collections.map((collection) => (
            <li key={collection.id} className="rounded-xl border border-white/10 p-3">
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-white">
                  {collection.name}
                </p>
                <span className="text-[11px] text-zinc-500">{collection.bookIds.length} books</span>
                <button
                  type="button"
                  aria-label={`Delete collection ${collection.name}`}
                  disabled={busy}
                  onClick={() => void remove(collection.id)}
                  className="rounded-full p-1 text-zinc-500 hover:text-red-300"
                >
                  <Trash2 size={13} aria-hidden />
                </button>
              </div>
              {canUseCollections && savedBooks.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {savedBooks.map((book) => {
                    const included = collection.bookIds.includes(book.id);
                    return (
                      <button
                        key={book.id}
                        type="button"
                        disabled={busy}
                        onClick={() => void toggleBook(collection.id, book.id, !included)}
                        className={
                          included
                            ? "rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-zinc-950"
                            : "rounded-full border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-zinc-300"
                        }
                      >
                        {included ? "✓ " : "+ "}
                        {book.title}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
