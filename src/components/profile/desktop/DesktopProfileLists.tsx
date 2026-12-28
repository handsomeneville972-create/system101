import Link from "next/link";
import { BookOpen, ChevronRight, LayoutGrid, Users } from "lucide-react";
import { formatBookPrice } from "@/lib/ebooku";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";

export function DesktopProfileEmpty({
  title,
  sub,
  ctaLabel,
  ctaHref,
}: {
  title: string;
  sub?: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <div className="dp-empty">
      <h2 className="dp-empty-title">{title}</h2>
      {sub ? <p className="dp-empty-sub">{sub}</p> : null}
      {ctaLabel && ctaHref ? (
        <Link href={ctaHref} className="dp-empty-cta">
          {ctaLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function DesktopAppsList({ apps }: { apps: AppListItem[] }) {
  return (
    <ul className="dp-list">
      {apps.map((app) => (
        <li key={app.id}>
          <Link href={`/apps/${app.slug ?? app.id}`} className="dp-list-row">
            <span className="dp-list-thumb">
              {app.icon_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={app.icon_url} alt="" draggable={false} />
              ) : (
                <LayoutGrid size={20} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="dp-list-title">{app.title}</span>
              <span className="dp-list-sub">
                {app.tagline || app.description || "App"}
              </span>
            </span>
            <ChevronRight size={18} className="dp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DesktopBooksList({ books }: { books: EbookListItem[] }) {
  return (
    <ul className="dp-list">
      {books.map((book) => (
        <li key={book.id}>
          <Link href={`/ebooku/${book.id}`} className="dp-list-row">
            <span className="dp-list-cover">
              {book.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={book.cover_url} alt="" draggable={false} />
              ) : (
                <BookOpen size={20} aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="dp-list-title">{book.title}</span>
              <span className="dp-list-sub">
                {book.author || "Shelf author"} ·{" "}
                {book.price_cents === 0
                  ? "Free"
                  : formatBookPrice(book.price_cents)}
              </span>
            </span>
            <ChevronRight size={18} className="dp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DesktopGroupsList({ groups }: { groups: ProfileGroup[] }) {
  return (
    <ul className="dp-list">
      {groups.map((group) => (
        <li key={group.slug}>
          <Link href={`/groups/${group.slug}`} className="dp-list-row">
            <span className="dp-list-thumb">
              <Users size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="dp-list-title">{group.name}</span>
              <span className="dp-list-sub">
                {group.interest.replace(/-/g, " ")} ·{" "}
                {group.active ? "Active" : "Forming"}
              </span>
            </span>
            <ChevronRight size={18} className="dp-list-chevron" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}