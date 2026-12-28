"use client";

import { useState } from "react";
import { Camera, Image as ImageIcon, Pencil, Repeat, Trash2, UserRound } from "lucide-react";
import { GenderPicker } from "@/components/profile/GenderPicker";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";
import { deleteAccount } from "@/lib/actions/account";

type AccountViewer = {
  id: string;
  email: string | null;
  name: string;
  username: string;
  handle: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string;
  category: string;
  genderDisplay?: GenderDisplay;
};

const PILL_BTN =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50";
const PILL_PRIMARY =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50";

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

export function SettingsAccountSection({
  viewer,
  genderDisplay,
  onEditProfile,
  onChangeAvatar,
  onChangeBanner,
  onRemoveAvatar,
  onRemoveBanner,
  onOpenAccount,
  onGenderChange,
}: {
  viewer: AccountViewer;
  genderDisplay: GenderDisplay;
  onEditProfile: () => void;
  onChangeAvatar: () => void;
  onChangeBanner: () => void;
  onRemoveAvatar: () => void;
  onRemoveBanner: () => void;
  onOpenAccount: () => void;
  onGenderChange: (value: GenderDisplay) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-center gap-4">
          {viewer.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={viewer.avatarUrl}
              alt=""
              draggable={false}
              className="avatar-octagon-clip h-16 w-16 shrink-0 object-cover"
            />
          ) : (
            <span className="avatar-octagon-clip inline-flex h-16 w-16 shrink-0 items-center justify-center bg-neutral-800 text-lg font-bold text-white">
              {initialsOf(viewer.name)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[20px] font-bold tracking-tight">
              {viewer.name}
            </h2>
            <p className="truncate text-[13px] text-[var(--muted)]">
              {viewer.handle || `@${viewer.username}`}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-[var(--silver)]">
              {viewer.category}
            </p>
          </div>
          <button type="button" onClick={onEditProfile} className={PILL_PRIMARY}>
            <Pencil size={14} aria-hidden />
            Edit profile
          </button>
        </div>
        {viewer.bio ? (
          <p className="mt-4 whitespace-pre-wrap text-[14px] leading-relaxed text-zinc-200">
            {viewer.bio}
          </p>
        ) : null}
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h3 className="text-[15px] font-bold tracking-tight">Photos and identity</h3>
        <div className="mt-3 divide-y divide-[var(--line)]">
          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Profile picture</p>
              <p className="text-[12px] text-[var(--muted)]">
                JPG, PNG or WebP, up to 2 MB. Shown in the octagon avatar frame.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onChangeAvatar} className={PILL_BTN}>
                <Camera size={14} aria-hidden />
                Change
              </button>
              {viewer.avatarUrl ? (
                <button type="button" onClick={onRemoveAvatar} className={PILL_BTN}>
                  Remove
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Banner</p>
              <p className="text-[12px] text-[var(--muted)]">
                Wide landscape image behind your profile, up to 5 MB.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onChangeBanner} className={PILL_BTN}>
                <ImageIcon size={14} aria-hidden />
                Change
              </button>
              {viewer.bannerUrl ? (
                <button type="button" onClick={onRemoveBanner} className={PILL_BTN}>
                  Remove
                </button>
              ) : null}
            </div>
          </div>

          <div className="py-3.5">
            <p className="text-[14px] font-semibold">Gender</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
              Shown as an icon next to Network on your profile. Choose Prefer not
              to say to show a circle instead.
            </p>
            <div className="dp-settings-gender dp-gender-scope mt-3">
              <GenderPicker
                value={parseGenderDisplay(genderDisplay)}
                onChange={onGenderChange}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h3 className="text-[15px] font-bold tracking-tight">Account</h3>
        <div className="mt-3 divide-y divide-[var(--line)]">
          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Email</p>
              <p className="truncate text-[13px] text-[var(--muted)]">
                {viewer.email ?? "No email on this account"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold">Accounts on this device</p>
              <p className="text-[12px] text-[var(--muted)]">
                Switch or add another account. Sessions are stored server-side and encrypted.
              </p>
            </div>
            <button type="button" onClick={onOpenAccount} className={PILL_BTN}>
              <Repeat size={14} aria-hidden />
              Manage accounts
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <UserRound size={16} className="shrink-0 text-[var(--muted)]" aria-hidden />
              <div>
                <p className="text-[14px] font-semibold">Account category</p>
                <p className="text-[12px] text-[var(--muted)]">
                  {viewer.category}
                </p>
              </div>
            </div>
            <button type="button" onClick={onEditProfile} className={PILL_BTN}>
              Change
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-[20px] border border-red-400/25 bg-[#0a0a0a] p-5">
        <h3 className="flex items-center gap-2 text-[15px] font-bold tracking-tight text-red-300">
          <Trash2 size={15} aria-hidden />
          Delete account
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Permanently removes your profile, posts, listings and saved files.
          Groups you lead are handed to their most active member. This cannot be
          undone.
        </p>
        {confirmDelete ? (
          <div
            className="mt-3 rounded-2xl border border-red-400/30 bg-red-500/[0.06] p-4"
            role="alertdialog"
            aria-label="Confirm account deletion"
          >
            <p className="text-[14px] font-bold text-red-200">
              Delete your account permanently?
            </p>
            {deleteError ? (
              <p role="alert" className="mt-2 text-[13px] font-semibold text-red-300">
                {deleteError}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => {
                  setConfirmDelete(false);
                  setDeleteError(null);
                }}
                className={PILL_BTN}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={async () => {
                  setDeleteBusy(true);
                  setDeleteError(null);
                  const result = await deleteAccount().catch(() => ({
                    ok: false,
                    error: "Could not delete your account. Try again.",
                  }));
                  if (!result?.ok) {
                    setDeleteBusy(false);
                    setDeleteError(result?.error ?? "Could not delete your account.");
                  }
                }}
                className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-red-500 px-4 text-[13px] font-bold text-white transition hover:bg-red-400 disabled:opacity-50"
              >
                {deleteBusy ? "Deleting…" : "Delete account"}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-3 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-red-400/40 px-4 text-[13px] font-bold text-red-300 transition hover:bg-red-500/10"
          >
            <Trash2 size={14} aria-hidden />
            Delete account
          </button>
        )}
      </section>
    </div>
  );
}
