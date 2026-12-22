"use client";

import { useEffect, useState } from "react";
import { Plus, Star, X } from "lucide-react";
import {
  loadShelfChoicesAction,
  toggleGroupShelfAction,
} from "@/lib/actions/group-chat";
import type { GroupShelfBook } from "@/lib/data/group-chat";
import { BottomSheet } from "./BottomSheet";
import { BookCover, EmptyWeb, Honeycomb } from "./group-ui";

export function ShelfBookSheet({
  slug,
  onClose,
  onAdded,
}: {
  slug: string;
  onClose: () => void;
  onAdded: (book: GroupShelfBook) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [books, setBooks] = useState<GroupShelfBook[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    loadShelfChoicesAction(slug)
      .then((result) => {
        if (!alive) return;
        if (!result.ok) {
          setError(result.error);
          setBooks([]);
        } else {
          setBooks(result.books);
        }
      })
      .catch(() => {
        if (alive) setError("Could not load books. Try again.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [attempt, slug]);

  const addBook = async (book: GroupShelfBook) => {
    if (addingId) return;
    setAddingId(book.id);
    setError(null);
    const result = await toggleGroupShelfAction({
      slug,
      ebookId: book.id,
      saved: true,
    });
    setAddingId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const added: GroupShelfBook = { ...book, createdAt: new Date().toISOString() };
    setBooks((prev) => prev.filter((item) => item.id !== book.id));
    onAdded(added);
  };

  return (
    <BottomSheet kind="shelf" titleId="gc-shelf-sheet-title" onClose={onClose}>
      <div className="relative">
        <Honeycomb
          from="right"
          className="pointer-events-none absolute -right-5 -top-3 h-28 w-56 opacity-30"
        />
        <div className="relative flex items-start gap-3.5">
          <div className="min-w-0 flex-1 pt-0.5">
            <h2
              id="gc-shelf-sheet-title"
              className="text-[26px] font-bold leading-tight text-white"
            >
              Add a book
            </h2>
            <p className="mt-1 text-[13.5px] leading-snug text-[#a3a3a3]">
              Published Ebooku books you can shelve for this group.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close add book"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="relative mt-5 rounded-[12px] border border-[rgba(248,113,113,0.4)] bg-[rgba(127,29,29,0.25)] px-3.5 py-2.5 text-[13px] text-[#fecaca]"
          >
            <p>{error}</p>
            {error.toLowerCase().includes("load") ? (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError(null);
                  setAttempt((n) => n + 1);
                }}
                className="mt-2 rounded-full border border-[rgba(235,235,235,0.38)] px-4 py-1.5 text-[12.5px] font-bold text-white active:scale-95"
              >
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="relative mt-5 flex flex-col gap-2.5">
          {loading ? (
            <>
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="flex animate-pulse items-center gap-3.5 rounded-[16px] bg-[#171717] p-3"
                >
                  <span className="h-16 w-[46px] shrink-0 rounded-[5px] bg-[#2a2a2a]" />
                  <span className="flex-1 space-y-2">
                    <span className="block h-3.5 w-2/3 rounded-full bg-[#2a2a2a]" />
                    <span className="block h-3 w-1/3 rounded-full bg-[#222]" />
                  </span>
                </div>
              ))}
            </>
          ) : books.length === 0 && !error ? (
            <EmptyWeb label="No more published books to add" />
          ) : (
            books.map((book) => (
              <div
                key={book.id}
                className="flex items-center gap-3.5 rounded-[16px] border border-[rgba(235,235,235,0.14)] bg-[#171717] p-3"
              >
                <BookCover
                  title={book.title}
                  author={book.author}
                  coverUrl={book.coverUrl}
                  width={46}
                  height={64}
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[14.5px] font-bold leading-snug text-white">
                    {book.title}
                  </p>
                  <p className="mt-0.5 truncate text-[12.5px] text-[#a3a3a3]">
                    {book.author} · {book.format}
                  </p>
                  {book.rating > 0 ? (
                    <p className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-white">
                      <Star size={12} fill="currentColor" aria-hidden />
                      {book.rating.toFixed(1)}
                      {book.ratingCount > 0 ? (
                        <span className="font-normal text-[#737373]">
                          ({book.ratingCount})
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={!!addingId}
                  onClick={() => void addBook(book)}
                  aria-label={`Add ${book.title} to shelf`}
                  className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black active:scale-95 disabled:opacity-60"
                >
                  {addingId === book.id ? (
                    <span
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black border-t-transparent"
                      aria-hidden
                    />
                  ) : (
                    <Plus size={14} aria-hidden />
                  )}
                  Add
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
