"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Camera, Trash2, X } from "lucide-react";
import { INTERESTS } from "@/lib/domain";
import type { GenderDisplay } from "@/lib/gender";
import { GenderPicker } from "@/components/profile/GenderPicker";
import {
  BANNER_UPLOAD_HINT,
  ProfileMediaInput,
  useProfileMedia,
} from "@/components/profile/profile-media";
import { DPAvatar, DPOctButton } from "./DesktopProfileShared";

export type DesktopEditFields = {
  displayName: string;
  username: string;
  category: string;
  bio: string;
};

export function DesktopEditProfile({
  initial,
  onClose,
  onSave,
  onGenderChange,
  onToast,
}: {
  initial: {
    displayName: string;
    username: string;
    category: string;
    bio: string;
    avatarUrl: string | null;
    bannerUrl: string | null;
    genderDisplay: GenderDisplay;
  };
  onClose: () => void;
  onSave: (fields: DesktopEditFields) => Promise<string | null>;
  onGenderChange: (value: GenderDisplay) => Promise<string | null>;
  onToast: (message: string) => void;
}) {
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [username, setUsername] = useState(initial.username);
  const [category, setCategory] = useState(initial.category || "Builder");
  const [bio, setBio] = useState(initial.bio);
  const [gender, setGender] = useState<GenderDisplay>(initial.genderDisplay);
  const [genderBusy, setGenderBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bannerMedia = useProfileMedia("banner", onToast);
  const avatarMedia = useProfileMedia("avatar", onToast);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const categories = Array.from(
    new Set([category || "Builder", ...INTERESTS.map((item) => item.label)]),
  );

  const selectGender = async (next: GenderDisplay) => {
    if (genderBusy || next === gender) return;
    const previous = gender;
    setGender(next);
    setGenderBusy(true);
    try {
      const result = await onGenderChange(next);
      if (result) {
        setGender(previous);
        onToast(result);
      } else {
        onToast("Gender updated");
      }
    } catch {
      setGender(previous);
      onToast("Could not save your gender.");
    } finally {
      setGenderBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const name = displayName.trim();
    const handle = username.trim().replace(/^@+/, "");
    if (!name) {
      setError("Display name is required.");
      return;
    }
    if (!handle) {
      setError("Username is required.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await onSave({
        displayName: name,
        username: handle,
        category,
        bio: bio.trim(),
      });
      if (result) {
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
    <div
      className="dp-edit-root"
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
    >
      <button
        type="button"
        className="dp-edit-backdrop"
        aria-label="Close edit profile"
        onClick={onClose}
      />
      <div className="dp-edit-panel no-scrollbar">
        <div className="dp-edit-head">
          <h2 className="dp-edit-title">Edit profile</h2>
          <DPOctButton
            label="Close edit profile"
            onClick={onClose}
            className="dp-oct-btn--sm"
          >
            <X size={17} strokeWidth={2} aria-hidden="true" />
          </DPOctButton>
        </div>

        <form className="dp-edit-form" onSubmit={submit}>
          <section className="dp-edit-media" aria-label="Profile media">
            <div className="dp-edit-banner">
              {initial.bannerUrl ? (
                // Banner URLs are signed or served through the media CDN.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={initial.bannerUrl}
                  alt="Profile banner"
                  draggable={false}
                />
              ) : (
                <div className="dp-edit-banner-fallback" aria-hidden="true" />
              )}
              <button
                type="button"
                aria-label="Change banner"
                disabled={bannerMedia.busy}
                onClick={bannerMedia.openPicker}
                className="dp-edit-camera dp-edit-camera--banner"
              >
                <Camera size={19} aria-hidden="true" />
              </button>
            </div>
            <div className="dp-edit-media-meta">
              <p className="dp-edit-hint">Banner: {BANNER_UPLOAD_HINT}</p>
              {initial.bannerUrl ? (
                <button
                  type="button"
                  className="dp-edit-remove"
                  disabled={bannerMedia.busy}
                  onClick={() => void bannerMedia.remove()}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove banner
                </button>
              ) : null}
            </div>

            <div className="dp-edit-avatar-row">
              <span className="dp-edit-avatar-wrap">
                <DPAvatar
                  src={initial.avatarUrl}
                  name={displayName || initial.displayName}
                  size={86}
                  eager
                />
                <button
                  type="button"
                  aria-label="Change profile picture"
                  disabled={avatarMedia.busy}
                  onClick={avatarMedia.openPicker}
                  className="dp-edit-camera dp-edit-camera--avatar"
                >
                  <Camera size={15} aria-hidden="true" />
                </button>
              </span>
              <div className="dp-edit-media-meta">
                <p className="dp-edit-hint">
                  Profile picture: JPG, PNG or WebP · max 2MB.
                </p>
                {initial.avatarUrl ? (
                  <button
                    type="button"
                    className="dp-edit-remove"
                    disabled={avatarMedia.busy}
                    onClick={() => void avatarMedia.remove()}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove picture
                  </button>
                ) : null}
              </div>
            </div>

            <ProfileMediaInput
              kind="banner"
              inputRef={bannerMedia.inputRef}
              onChange={bannerMedia.handleInput}
            />
            <ProfileMediaInput
              kind="avatar"
              inputRef={avatarMedia.inputRef}
              onChange={avatarMedia.handleInput}
            />
          </section>

          <div className="dp-edit-fields">
            <label className="dp-edit-label">
              Display name
              <input
                className="dp-edit-input"
                value={displayName}
                maxLength={60}
                onChange={(event) => setDisplayName(event.target.value)}
                required
              />
            </label>
            <label className="dp-edit-label">
              Username
              <input
                className="dp-edit-input"
                value={username}
                maxLength={21}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>
            <label className="dp-edit-label">
              Interest
              <select
                className="dp-edit-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="dp-edit-label">
              Bio
              <textarea
                className="dp-edit-input dp-edit-textarea"
                rows={4}
                maxLength={300}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
              />
            </label>
          </div>

          <section
            className="dp-edit-gender dp-gender-scope"
            aria-labelledby="dp-edit-gender-label"
          >
            <h3 id="dp-edit-gender-label" className="dp-edit-gender-title">
              Gender
            </h3>
            <p className="dp-edit-gender-helper">
              Shown as an icon next to Network on your profile. Choose Prefer
              not to say to show a circle instead.
            </p>
            <GenderPicker
              value={gender}
              onChange={(value) => void selectGender(value)}
              disabled={genderBusy}
            />
          </section>

          {error ? (
            <p role="alert" className="dp-edit-error">
              {error}
            </p>
          ) : null}

          <div className="dp-edit-footer">
            <button
              type="button"
              className="dp-edit-cancel"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="dp-edit-save" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DesktopEditProfile;