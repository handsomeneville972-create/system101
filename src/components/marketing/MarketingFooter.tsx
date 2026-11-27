import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { SITE } from "@/lib/site";

async function getYear() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

const EXPLORE = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/findem", label: "Community" },
  { href: "/ebooku", label: "Library" },
  { href: "/decourse", label: "Courses" },
  { href: "/apps", label: "Apps" },
] as const;

const COMPANY = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

const LINK =
  "rounded-sm text-sm text-zinc-400 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

export async function MarketingFooter() {
  const year = await getYear();

  return (
    <footer className="border-t border-white/[0.08] bg-[#050505]">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              aria-label={`${SITE.name} home`}
              className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-4 focus-visible:ring-offset-[#050505]"
            >
              <Image
                src={SITE.logo}
                alt={SITE.name}
                width={406}
                height={396}
                className="h-7 w-7 object-contain"
              />
              <span
                aria-hidden="true"
                className="text-[15px] font-semibold tracking-[-0.035em] text-white"
              >
                {SITE.name}
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-400">
              {SITE.tagline}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-400">
              {SITE.name} is a project of {SITE.legalName}.
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Company
            </h2>
            <ul className="mt-4 space-y-2.5">
              {COMPANY.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={`mailto:${SITE.email}`} className={LINK}>
                  {SITE.email}
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.08] pt-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {SITE.name} · From {SITE.legalName}
          </p>
          <p>Built for the work between people.</p>
        </div>
      </div>
    </footer>
  );
}
