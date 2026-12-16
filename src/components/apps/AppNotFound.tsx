import Link from "next/link";

/** Public 404 for listing URLs: soft-deleted, unknown, or never published. */
export function AppNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      <p className="text-xs font-medium uppercase tracking-widest text-zinc-500">404</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">This app isn&apos;t here</h1>
      <p className="mt-2 text-sm leading-6 text-zinc-400">
        The listing was removed or never existed. Browse the directory for something that does.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/apps"
          className="btn-pill bg-white px-5 py-2.5 text-sm font-medium text-black hover:bg-zinc-200"
        >
          Browse apps
        </Link>
        <Link
          href="/"
          className="btn-pill border border-white/[0.14] px-5 py-2.5 text-sm text-zinc-200 hover:bg-white/[0.04]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
