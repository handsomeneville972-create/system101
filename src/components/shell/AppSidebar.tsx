"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowUpRight, PanelLeftClose, X } from "lucide-react";
import { NAV_LINKS, type NavItem } from "@/lib/nav";
import { OctIcon } from "@/components/shell/oct-icon";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/cn";
import { useSidebar } from "@/components/shell/sidebar-context";
import { isStandaloneShellPath } from "@/components/shell/shell-visibility";

function isActive(pathname: string, href: string) {
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  const isMail = item.href.startsWith("mailto:");
  const isExternal = item.external === true || item.href.startsWith("http");
  const className = cn(
    "spin-hover group relative flex h-11 w-full shrink-0 items-center gap-3 rounded-full px-2.5 text-left text-[15px] font-semibold tracking-tight transition",
    active
      ? "bg-white text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,.18)]"
      : "text-zinc-200 hover:bg-[var(--surface-3)]",
    collapsed &&
      "rail-tile md:mx-0 md:h-[52px] md:w-full md:justify-center md:gap-0 md:rounded-none md:px-0",
    collapsed && !active && "md:text-zinc-200 md:hover:text-white",
    collapsed &&
      active &&
      "md:bg-transparent md:text-[var(--accent)] md:shadow-none",
  );
  const title = collapsed ? item.label : undefined;
  const activeAttr = active && collapsed ? "true" : undefined;
  const content = (
    <>
      {collapsed && active ? (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 z-10 hidden h-9 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)] md:block"
        />
      ) : null}
      <OctIcon size={34} light={active} className={collapsed ? "md:hidden" : undefined}>
        <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden />
      </OctIcon>
      {collapsed ? (
        <OctIcon size={46} accent={active} className="hidden md:inline-flex">
          <Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden />
        </OctIcon>
      ) : null}
      <span className={cn("truncate whitespace-nowrap", collapsed && "md:hidden")}>
        {item.label}
      </span>
      {isExternal ? (
        <ArrowUpRight
          className={cn("ml-auto h-3.5 w-3.5 shrink-0 opacity-70", collapsed && "md:hidden")}
          aria-hidden
        />
      ) : null}
    </>
  );

  if (isExternal) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        title={title}
        data-active={activeAttr}
        className={className}
      >
        {content}
      </a>
    );
  }

  if (isMail) {
    return (
      <a href={item.href} title={title} data-active={activeAttr} className={className}>
        {content}
      </a>
    );
  }

  return (
    <Link
      href={item.href}
      title={title}
      aria-current={active ? "page" : undefined}
      data-active={activeAttr}
      className={className}
    >
      {content}
    </Link>
  );
}

function SidebarSection({
  title,
  links,
  pathname,
  collapsed,
  divider,
  messages,
  inbox,
}: {
  title: string;
  links: NavItem[];
  pathname: string;
  collapsed: boolean;
  divider?: boolean;
  messages?: ReactNode;
  inbox?: ReactNode;
}) {
  return (
    <section className={cn(divider && "mt-2 border-t border-white/[0.06] pt-2")}>
      <h2 className="sr-only">{title}</h2>
      <ul className="space-y-1">
        {links.map((item) => {
          const inert =
            item.external === true ||
            item.href.startsWith("http") ||
            item.href.startsWith("mailto:");
          return (
            <li key={item.href}>
              <SidebarLink
                item={item}
                active={!inert && isActive(pathname, item.href)}
                collapsed={collapsed}
              />
            </li>
          );
        })}
        {messages ? <li>{messages}</li> : null}
        {inbox ? <li>{inbox}</li> : null}
      </ul>
    </section>
  );
}

export function AppSidebar({
  account,
  company,
  messages,
  inbox,
}: {
  account: ReactNode;
  company: ReactNode;
  messages?: ReactNode;
  inbox?: ReactNode;
}) {
  const {
    collapsed,
    mounted,
    mobileOpen,
    isDesktop,
    toggleCollapsed,
    closeMobile,
  } = useSidebar();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [mobileOpen]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Tab") return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // A group chat is a full-screen surface: no sidebar, mobile header or
  // content offset. The inbox at /messages keeps the regular shell.
  if (isStandaloneShellPath(pathname)) return null;

  return (
    <>
      <div
        aria-hidden
        onClick={closeMobile}
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        id="app-sidebar"
        aria-label="Main navigation"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen ? true : undefined}
        inert={!isDesktop && !mobileOpen ? true : undefined}
        data-collapsed={collapsed ? "true" : "false"}
        onKeyDown={handleKeyDown}
        onClickCapture={(event) => {
          if ((event.target as Element).closest("a[href]")) closeMobile();
        }}
        onSubmitCapture={closeMobile}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[284px] max-w-[85vw] flex-col overflow-hidden border-r hairline bg-[var(--sidebar,#0a0a0c)] text-zinc-200 md:max-w-none",
          "max-md:transition-transform max-md:duration-300 max-md:ease-[cubic-bezier(0.4,0,0.2,1)]",
          mounted
            ? "md:transition-[width] md:duration-300 md:ease-out"
            : "md:transition-none",
          collapsed ? "md:w-[64px] lg:w-[76px]" : "md:w-[248px]",
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full",
        )}
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center gap-1 px-2.5",
            collapsed && "md:justify-center md:px-0",
          )}
        >
          <Link
            href="/"
            onClick={closeMobile}
            aria-label={`${SITE.name} home`}
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1.5 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
              collapsed && "md:hidden",
            )}
          >
            <Image
              src={SITE.logo}
              alt={SITE.name}
              width={406}
              height={396}
              className="h-7 w-7 shrink-0"
              priority
            />
            <span className="truncate text-sm font-semibold tracking-tight">
              {SITE.name}
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 md:hidden"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="app-sidebar"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "hidden shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 md:inline-flex",
              collapsed
                ? "rail-tile h-[54px] w-full text-zinc-200"
                : "h-9 w-9 rounded-lg text-zinc-300 hover:bg-white/5 hover:text-white"
            )}
          >
            {collapsed ? (
              <Image
                src={SITE.logo}
                alt=""
                width={406}
                height={396}
                className="h-9 w-9 shrink-0"
              />
            ) : (
              <PanelLeftClose className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>

        <div className="sidebar-scroll flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-1.5 py-2 data-[collapsed=true]:md:px-0">
          <nav aria-label="Primary" className="shrink-0">
            <SidebarSection
              title="Explore"
              links={NAV_LINKS}
              pathname={pathname}
              collapsed={collapsed}
              messages={messages}
              inbox={inbox}
            />
          </nav>

          <div className={cn("mt-auto shrink-0", collapsed && "md:hidden")}>
            {company}
          </div>
        </div>

        <div className="shrink-0 border-t hairline p-1.5">{account}</div>
      </aside>
    </>
  );
}
