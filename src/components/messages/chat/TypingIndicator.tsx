export function TypingIndicator({ names }: { names: string[] }) {
  const visible = names.filter(Boolean).slice(0, 3);
  const label =
    visible.length === 0
      ? null
      : visible.length === 1
        ? `${visible[0]} is typing`
        : visible.length === 2
          ? `${visible[0]} and ${visible[1]} are typing`
          : "Several people are typing";

  return (
    <div className="flex h-5 items-center gap-1.5 text-xs text-[#71717A]" aria-live="polite">
      {label ? (
        <>
          <span className="truncate">{label}</span>
          <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
            <span className="h-1 w-1 animate-pulse rounded-full bg-zinc-500" />
            <span className="h-1 w-1 animate-pulse rounded-full bg-zinc-500 [animation-delay:150ms]" />
            <span className="h-1 w-1 animate-pulse rounded-full bg-zinc-500 [animation-delay:300ms]" />
          </span>
        </>
      ) : (
        <span className="sr-only">No one is typing</span>
      )}
    </div>
  );
}
