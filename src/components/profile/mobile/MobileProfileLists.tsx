"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  LayoutGrid,
  Users,
} from "lucide-react";
import { formatBookPrice } from "@/lib/ebooku";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";

export function MobileProfileEmpty({ label }: { label: string }) {
  return <p className="mp-empty">{label}</p>;
}

export function MobileAppsList({ apps }: { apps: AppListItem[] }) {
  if (apps.length === 0) {
    return <MobileProfileEmpty label="No apps yet." />;
  }
  return (
    <ul className="mp-list">
      {apps.map((app) => (
        <li key={app.id}>
          <Link href={`/apps/${app.slug ?? app.id}`} className="mp-list-row">
            <span className="mp-list-thumb">
              {app.icon_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={app.icon_url} alt="" draggable={false} />
              ) : (
                <LayoutGrid size={20} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="mp-list-title">{app.title}</span>
              <span className="mp-list-sub">
                {app.tagline || app.description || "App"}
              </span>
            </span>
            <ChevronRight size={18} className="mp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MobileBooksList({ books }: { books: EbookListItem[] }) {
  if (books.length === 0) {
    return <MobileProfileEmpty label="No books yet." />;
  }
  return (
    <ul className="mp-list">
      {books.map((book) => (
        <li key={book.id}>
          <Link href={`/ebooku/${book.id}`} className="mp-list-row">
            <span className="mp-list-cover">
              {book.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={book.cover_url} alt="" draggable={false} />
              ) : (
                <BookOpen size={20} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="mp-list-title">{book.title}</span>
              <span className="mp-list-sub">
                {book.author || "Shelf author"}
                {book.price_cents === 0
                  ? " · Free"
                  : ` · ${formatBookPrice(book.price_cents)}`}
              </span>
            </span>
            <ChevronRight size={18} className="mp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MobileGroupsList({ groups }: { groups: ProfileGroup[] }) {
  if (groups.length === 0) {
    return <MobileProfileEmpty label="No groups yet." />;
  }
  return (
    <ul className="mp-list">
      {groups.map((group) => (
        <li key={group.slug}>
          <Link href={`/groups/${group.slug}`} className="mp-list-row">
            <span className="mp-list-thumb">
              <Users size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="mp-list-title">{group.name}</span>
              <span className="mp-list-sub">
                {group.interest.replace(/-/g, " ")} ·{" "}
                {group.active ? "Active" : "Forming"}
              </span>
            </span>
            <ChevronRight size={18} className="mp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
