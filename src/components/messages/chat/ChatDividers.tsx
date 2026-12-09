export function DayDivider({ label }: { label: string }) {
  return (
    <div className="my-5 flex items-center gap-3 px-1" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-[#1E1E1E]" />
      <span
        suppressHydrationWarning
        className="rounded-full border border-[#262626] bg-[#161616] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#8E8E93]"
      >
        {label}
      </span>
      <span className="h-px flex-1 bg-[#1E1E1E]" />
    </div>
  );
}

export function UnreadDivider() {
  return (
    <div className="my-4 flex items-center gap-3 px-1" role="separator" aria-label="New messages">
      <span className="h-px flex-1 bg-white/20" />
      <span className="rounded-full border border-white/25 bg-[#161616] px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-200">
        New Messages
      </span>
      <span className="h-px flex-1 bg-white/20" />
    </div>
  );
}
