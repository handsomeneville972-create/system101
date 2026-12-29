import type { ReactNode } from "react";
import { connection } from "next/server";
import { LegalNav } from "@/components/legal/LegalNav";
import { ReadingProgress } from "@/components/legal/ReadingProgress";
import { TableOfContents, type TocItem } from "@/components/legal/TableOfContents";
import { LegalFooter } from "@/components/legal/LegalFooter";
import type { LegalNavItem } from "@/lib/legal/legal-nav";

export async function LegalShell({
  activeId,
  toc,
  lastUpdated,
  version = "1.0",
  searchPlaceholder = "Search terms...",
  children,
}: {
  activeId: LegalNavItem["id"];
  toc: TocItem[];
  lastUpdated: string;
  version?: string;
  searchPlaceholder?: string;
  children: ReactNode;
}) {
  await connection();
  const year = new Date().getFullYear();
  return (
    <div className="legal-shell">
      <ReadingProgress />
      <div className="legal-blueprint-grid" aria-hidden="true" />
      <div className="legal-frame">
        <aside className="legal-sidebar-left legal-mobile-header">
          <LegalNav
            activeId={activeId}
            geometry={
              activeId === "privacy"
                ? "octagons"
                : activeId === "about"
                  ? "contours"
                  : "polyhedron"
            }
          />
        </aside>
        <div className="legal-body">
          <div className="legal-columns">
            <main className="legal-center">{children}</main>
            <aside className="legal-sidebar-right">
              <TableOfContents
                items={toc}
                variant="desktop"
                lastUpdated={lastUpdated}
                searchPlaceholder={searchPlaceholder}
                brandVariant={
                  activeId === "privacy"
                    ? "privacy"
                    : activeId === "about"
                      ? "about"
                      : "terms"
                }
              />
            </aside>
          </div>
          <div className="legal-footer-wrap">
            <LegalFooter
              version={version}
              lastUpdated={lastUpdated}
              year={year}
              variant={
                activeId === "privacy"
                  ? "privacy"
                  : activeId === "about"
                    ? "about"
                    : "terms"
              }
              documentLabel={
                activeId === "privacy"
                  ? "Privacy"
                  : activeId === "about"
                    ? "About"
                    : "Terms"
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
