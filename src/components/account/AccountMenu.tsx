"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Crown, FileText, Info, LogOut, Plus, Repeat, ShieldCheck, UserRound } from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { OctIcon } from "@/components/shell/oct-icon";
import { addAccount, signOut, switchAccount } from "@/lib/actions/auth";

export type AccountMenuAccount = {
  userId: string;
  name: string;
  handle: string;
  email: string | null;
  avatarUrl: string | null;
  isCurrent: boolean;
};

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "U"
  );
}

function AccountAvatar({
  account,
  size = 34,
}: {
  account: Pick<AccountMenuAccount, "name" | "avatarUrl">;
  size?: number;
}) {
  if (account.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={account.avatarUrl}
        alt=""
        draggable={false}
        className="shrink-0 rounded-full object-cover ring-1 ring-white/10"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-white ring-1 ring-white/10"
      style={{ width: size, height: size }}
    >
      {initialsOf(account.name)}
    </span>
  );
}

function CurrentAccountHeader({ current }: { current: AccountMenuAccount }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-neutral-800 px-2.5 pb-2.5 pt-1.5">
      <AccountAvatar account={current} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-white">{current.name}</p>
        <p className="truncate text-[11px] text-zinc-500">{current.handle}</p>
      </div>
      <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-zinc-300">
        Current
      </span>
    </div>
  );
}

function AccountMenuContent({
  current,
  accounts,
  onDone,
}: {
  current: AccountMenuAccount;
  accounts: AccountMenuAccount[];
  onDone?: () => void;
}) {
  const [view, setView] = useState<"main" | "switch">("main");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const others = accounts.filter(
    (account) => !account.isCurrent && account.userId !== current.userId,
  );

  const switchTo = (userId: string) => {
    setError(null);
    startTransition(async () => {
      const result = await switchAccount(userId);
      if (!result.ok) {
        setError(result.error ?? "Could not switch account.");
        return;
      }
      onDone?.();
      window.location.assign("/home");
    });
  };

  if (view === "switch") {
    return (
      <div className="flex flex-col">
        <button
          type="button"
          onClick={() => setView("main")}
          className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] font-bold text-zinc-400 hover:bg-neutral-900 hover:text-white"
        >
          <ArrowLeft size={14} aria-hidden /> Switch account
        </button>
        <div className="mt-1 flex flex-col gap-0.5">
          {others.map((account) => (
            <button
              key={account.userId}
              type="button"
              disabled={pending}
              onClick={() => switchTo(account.userId)}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-neutral-900 disabled:opacity-50"
            >
              <AccountAvatar account={account} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-zinc-100">
                  {account.name}
                </span>
                <span className="block truncate text-[11px] text-zinc-500">
                  {account.handle}
                </span>
              </span>
              <ChevronRight size={14} className="text-zinc-500" aria-hidden />
            </button>
          ))}
          <form action={addAccount} className="mt-1 border-t border-neutral-800 pt-1.5">
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold text-zinc-300 transition hover:bg-neutral-900 hover:text-white"
            >
              <Plus size={15} aria-hidden /> Add account
            </button>
          </form>
        </div>
        {error ? <p className="px-2.5 pt-2 text-[11px] text-red-300">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <CurrentAccountHeader current={current} />
      <div className="mt-1.5 flex flex-col gap-0.5">
        {others.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setView("switch");
            }}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
          >
            <Repeat size={16} aria-hidden /> Switch account
          </button>
        ) : null}
        <Link
          href="/subscription"
          onClick={() => onDone?.()}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
        >
          <Crown size={16} aria-hidden /> Subscription
        </Link>
        <Link
          href="/legal/terms"
          onClick={() => onDone?.()}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
        >
          <FileText size={16} aria-hidden /> Terms
        </Link>
        <Link
          href="/privacy"
          onClick={() => onDone?.()}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
        >
          <ShieldCheck size={16} aria-hidden /> Privacy
        </Link>
        <Link
          href="/about"
          onClick={() => onDone?.()}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
        >
          <Info size={16} aria-hidden /> About
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-red-300 transition hover:bg-neutral-900"
          >
            <LogOut size={16} aria-hidden /> Sign out
          </button>
        </form>
        {others.length === 0 ? (
          <form action={addAccount}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-[13px] font-semibold text-zinc-100 transition hover:bg-neutral-900"
            >
              <Plus size={16} aria-hidden /> Add account
            </button>
          </form>
        ) : null}
      </div>
      {error ? <p className="px-2.5 pt-1 text-[11px] text-red-300">{error}</p> : null}
    </div>
  );
}

export function AccountMenuButton({
  current,
  accounts,
  className,
  menuClassName = "bottom-[calc(100%+8px)] left-0 w-64",
  iconSize = 34,
  glyphSize,
  iconOnly = false,
}: {
  current: AccountMenuAccount;
  accounts: AccountMenuAccount[];
  className: string;
  menuClassName?: string;
  iconSize?: number;
  glyphSize?: number;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const glyph = glyphSize ?? (iconOnly ? 25 : 19);
  return (
    <div className="relative w-full">
      <button
        type="button"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={className}
      >
        <OctIcon size={iconSize}>
          <UserRound
            size={glyph}
            strokeWidth={1.75}
            aria-hidden
          />
        </OctIcon>
        {iconOnly ? null : <span>Account</span>}
      </button>
      {open ? (
        <AnchoredMenu
          label="Account menu"
          className={menuClassName}
          innerClassName="rounded-2xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-2xl"
          onClose={() => setOpen(false)}
        >
          <AccountMenuContent
            current={current}
            accounts={accounts}
            onDone={() => setOpen(false)}
          />
        </AnchoredMenu>
      ) : null}
    </div>
  );
}

export function AccountActionsInline({
  current,
  accounts,
  onDone,
}: {
  current: AccountMenuAccount;
  accounts: AccountMenuAccount[];
  onDone?: () => void;
}) {
  return (
    <AccountMenuContent
      current={current}
      accounts={accounts}
      onDone={onDone}
    />
  );
}
