import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbList,
  type BreadcrumbItem,
} from "@/lib/structured-data";

export function Breadcrumbs({
  path,
  items,
}: {
  path: string;
  items: BreadcrumbItem[];
}) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li key={item.href} className="flex items-center gap-1.5">
                {index > 0 ? (
                  <ChevronRight
                    className="h-3 w-3 shrink-0 text-zinc-500"
                    aria-hidden="true"
                  />
                ) : null}
                {last ? (
                  <span aria-current="page" className="text-zinc-300">
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="rounded-sm transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbList(path, items)} />
    </>
  );
}
