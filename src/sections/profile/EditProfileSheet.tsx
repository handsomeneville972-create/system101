"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { INTERESTS } from "@/lib/domain";
import type { OwnProfile } from "./profileData";

/** Edit profile sheet persisted through updateOwnProfile. */
export function EditProfileSheet({
  initial,
  onClose,
  onSave,
}: {
  initial: OwnProfile;
  onClose: () => void;
  onSave: (next: OwnProfile) => Promise<string | null | void>;
}) {
  const [form, setForm] = useState<OwnProfile>(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const field = "mt-1.5 w-full px-4 text-[15px]";
  const categories = Array.from(
    new Set([initial.category || "Builder", ...INTERESTS.map((item) => item.label)]),
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await onSave(form);
      if (typeof result === "string" && result) {
        setError(result);
        return;
      }
      onClose();
    } catch {
      setError("Could not save your profile.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-default bg-black/70"
        onClick={onClose}
      />
      <div
        className="sheet-in relative max-h-[88vh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-[var(--surface-2)] p-6 shadow-2xl sm:rounded-[28px]"
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold tracking-tight">Edit profile</h2>
          <button
            type="button"
            aria-label="Close edit profile"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)] transition hover:text-white"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <form className="mt-5 flex flex-col gap-4" onSubmit={submit}>
          <label className="text-[13px] font-bold text-[var(--silver)]">
            Display name
            <input
              className={field}
              value={form.displayName}
              maxLength={60}
              onChange={(event) =>
                setForm({ ...form, displayName: event.target.value })
              }
              required
            />
          </label>
          <label className="text-[13px] font-bold text-[var(--silver)]">
            Username
            <input
              className={field}
              value={form.handle}
              maxLength={21}
              onChange={(event) =>
                setForm({ ...form, handle: event.target.value })
              }
              required
            />
          </label>
          <label className="text-[13px] font-bold text-[var(--silver)]">
            Category
            <select
              className={field}
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className="text-[13px] font-bold text-[var(--silver)]">
            Bio
            <textarea
              className={`${field} py-3`}
              rows={4}
              maxLength={300}
              value={form.bio}
              onChange={(event) =>
                setForm({ ...form, bio: event.target.value })
              }
            />
          </label>
          {error ? (
            <p role="alert" className="text-[13px] font-medium text-red-400">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending}
            className="mt-1 rounded-full bg-white py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditProfileSheet;
