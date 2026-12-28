"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, Camera, Trash2 } from "lucide-react";
import { INTERESTS } from "@/lib/domain";
import type { GenderDisplay } from "@/lib/gender";
import {
  BANNER_UPLOAD_HINT,
  ProfileMediaInput,
  useProfileMedia,
} from "@/components/profile/profile-media";
import { GenderPicker } from "@/components/profile/GenderPicker";
import {
  MobileProfileAvatar,
  MobileProfileOctButton,
} from "./MobileProfileShared";

export type MobileEditFields = {
  displayName: string;
  username: string;
  category: string;
  bio: string;
};

export function MobileEditProfile({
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
  onSave: (fields: MobileEditFields) => Promise<string | null>;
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
    <div className="mp-edit-root" role="dialog" aria-modal="true" aria-label="Edit profile">
      <header className="mp-edit-head">
        <MobileProfileOctButton label="Close edit profile" onClick={onClose}>
          <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
        </MobileProfileOctButton>
        <h2 className="mp-edit-title">Edit profile</h2>
        <span className="mp-edit-head-spacer" aria-hidden="true" />
      </header>

      <form className="mp-edit-scroll no-scrollbar" onSubmit={submit}>
        <section className="mp-edit-media-section" aria-label="Profile media">
          <div className="mp-edit-banner">
            {initial.bannerUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={initial.bannerUrl} alt="Profile banner" draggable={false} />
            ) : (
              <div className="mp-edit-banner-fallback" aria-hidden="true" />
            )}
            <button
              type="button"
              aria-label="Change banner"
              disabled={bannerMedia.busy}
              onClick={bannerMedia.openPicker}
              className="mp-edit-camera mp-edit-camera--banner"
            >
              <Camera size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="mp-edit-media-meta">
            <p className="mp-edit-hint">Banner: {BANNER_UPLOAD_HINT}</p>
            {initial.bannerUrl ? (
              <button
                type="button"
                className="mp-edit-remove"
                disabled={bannerMedia.busy}
                onClick={() => void bannerMedia.remove()}
              >
                <Trash2 size={15} aria-hidden="true" />
                Remove banner
              </button>
            ) : null}
          </div>

          <div className="mp-edit-avatar-row">
            <span className="mp-edit-avatar-wrap">
              <MobileProfileAvatar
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
                className="mp-edit-camera mp-edit-camera--avatar"
              >
                <Camera size={16} aria-hidden="true" />
              </button>
            </span>
            <div className="mp-edit-media-meta">
              <p className="mp-edit-hint">
                Profile picture: JPG, PNG or WebP · max 2MB.
              </p>
              {initial.avatarUrl ? (
                <button
                  type="button"
                  className="mp-edit-remove"
                  disabled={avatarMedia.busy}
                  onClick={() => void avatarMedia.remove()}
                >
                  <Trash2 size={15} aria-hidden="true" />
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

        <div className="mp-edit-fields">
          <label className="mp-edit-label">
            Display name
            <input
              className="mp-edit-input"
              value={displayName}
              maxLength={60}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </label>

          <label className="mp-edit-label">
            Username
            <input
              className="mp-edit-input"
              value={username}
              maxLength={21}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>

          <label className="mp-edit-label">
            Interest
            <select
              className="mp-edit-input"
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

          <label className="mp-edit-label">
            Bio
            <textarea
              className="mp-edit-input mp-edit-textarea"
              rows={4}
              maxLength={300}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
            />
          </label>
        </div>

        <section className="mp-edit-gender" aria-labelledby="mp-gender-label">
          <h3 id="mp-gender-label" className="mp-gender-title">
            Gender
          </h3>
          <p className="mp-gender-helper">
            Shown as an icon next to Network on your profile. Choose Prefer not
            to say to show a circle instead.
          </p>
          <GenderPicker
            value={gender}
            onChange={(value) => void selectGender(value)}
            disabled={genderBusy}
          />
        </section>

        {error ? (
          <p role="alert" className="mp-edit-error">
            {error}
          </p>
        ) : null}

        <button type="submit" className="mp-edit-save" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}

export default MobileEditProfile;
