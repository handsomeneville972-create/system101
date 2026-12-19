"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

export function AppGallery({
  title,
  screenshots,
  interactive = true,
}: {
  title: string;
  screenshots: string[];
  interactive?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const safeActive = Math.min(active, Math.max(screenshots.length - 1, 0));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const move = useCallback(
    (direction: 1 | -1) => {
      if (screenshots.length < 2) return;
      setActive((current) => {
        const next = current + direction;
        if (next < 0) return screenshots.length - 1;
        if (next >= screenshots.length) return 0;
        return next;
      });
    },
    [screenshots.length]
  );

  if (screenshots.length === 0) return null;

  return (
    <div>
      <div className="relative">
        <button
          type="button"
          onClick={() => interactive && setOpen(true)}
          aria-label={interactive ? `Expand ${title} screenshot ${safeActive + 1}` : undefined}
          className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070707] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <Image
            src={screenshots[safeActive]}
            alt={`${title} screenshot ${safeActive + 1}`}
            fill
            unoptimized
            sizes="(min-width: 1024px) 760px, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.01]"
          />
          {interactive ? (
            <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-[11px] text-zinc-200 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Expand className="h-3 w-3" aria-hidden />
              Expand
            </span>
          ) : null}
        </button>

        {interactive && screenshots.length > 1 ? (
          <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full border border-white/15 bg-black/70 p-1 backdrop-blur">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous screenshot"
              className="grid h-7 w-7 place-items-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
            </button>
            <span className="px-1 text-[10px] tabular-nums text-zinc-400">
              {safeActive + 1} / {screenshots.length}
            </span>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next screenshot"
              className="grid h-7 w-7 place-items-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ) : null}
      </div>

      {screenshots.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Screenshots">
          {screenshots.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show screenshot ${index + 1}`}
              aria-pressed={index === safeActive}
              className={
                index === safeActive
                  ? "relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-white/40"
                  : "relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-white/[0.08] opacity-70 transition-opacity hover:opacity-100"
              }
            >
              <Image
                src={src}
                alt=""
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="m-auto max-h-[92dvh] w-[min(1180px,94vw)] overflow-visible bg-transparent p-0 backdrop:bg-black/90"
      >
        <div className="relative overflow-hidden rounded-xl border border-white/15 bg-black">
          <Image
            src={screenshots[safeActive]}
            alt={`${title} screenshot ${safeActive + 1}`}
            width={1600}
            height={1000}
            unoptimized
            className="h-auto max-h-[82dvh] w-full object-contain"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/70 text-zinc-200 hover:bg-black"
            aria-label="Close screenshots"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
          {screenshots.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => move(-1)}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/70 text-zinc-200 hover:bg-black"
                aria-label="Previous screenshot"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/70 text-zinc-200 hover:bg-black"
                aria-label="Next screenshot"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </>
          ) : null}
          <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] text-zinc-300">
            {safeActive + 1} / {screenshots.length}
          </p>
        </div>
      </dialog>
    </div>
  );
}
