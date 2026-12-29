import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { MobileMenu } from "@/components/marketing/MobileMenu";
import { getUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/findem", label: "Guilds" },
  { href: "/ebooku", label: "Shelf" },
  { href: "/decourse", label: "Courses" },
  { href: "/apps", label: "Apps" },
  { href: "/legal/terms", label: "Terms" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

const LINK =
  "rounded-sm text-sm text-zinc-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

function HeaderActionsView({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <Link
        href="/home"
        className="btn-pill inline-flex min-h-10 items-center bg-white px-4 text-sm font-medium text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        Open your rooms
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/auth/sign-in"
        className="btn-pill inline-flex min-h-10 items-center px-3 text-sm text-zinc-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        Sign in
      </Link>
      <Link
        href="/auth/sign-up"
        className="btn-pill inline-flex min-h-10 items-center bg-white px-4 text-sm font-medium text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        Create account
      </Link>
    </div>
  );
}

async function HeaderActions() {
  const user = await getUser();
  return <HeaderActionsView signedIn={Boolean(user)} />;
}

function Brand() {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name} home`}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-4 focus-visible:ring-offset-black"
    >
      <Image
        src={SITE.logo}
        alt={SITE.name}
        width={406}
        height={396}
        className="h-7 w-7 object-contain"
        priority
      />
      <span
        aria-hidden="true"
        className="text-[15px] font-semibold tracking-[-0.035em] text-white"
      >
        {SITE.name}
      </span>
    </Link>
  );
}

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Brand />

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={LINK}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-1 lg:flex">
          <Suspense fallback={<HeaderActionsView signedIn={false} />}>
            <HeaderActions />
          </Suspense>
        </div>

        <MobileMenu>
          <nav aria-label="Mobile" className="flex flex-col">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2.5 text-sm text-zinc-300 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-2 border-t border-white/[0.08] pt-2">
            <Suspense fallback={<HeaderActionsView signedIn={false} />}>
              <HeaderActions />
            </Suspense>
          </div>
        </MobileMenu>
      </div>
    </header>
  );
}
