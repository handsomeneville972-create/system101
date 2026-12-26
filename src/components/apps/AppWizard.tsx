"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  createApp,
  discardUploads,
  prepareUpload,
  updateApp,
} from "@/lib/actions/apps";
import type { AppOwnerRecord } from "@/lib/data/apps";
import { INTERESTS } from "@/lib/domain";
import {
  APP_LIMITS,
  LICENSE_SUGGESTIONS,
  PLATFORM_OPTIONS,
  PLATFORM_VALUES,
  PRICING_OPTIONS,
  UPLOAD_LIMITS,
} from "@/lib/app-fields";
import {
  EMPTY_APP_FORM,
  appendAppForm,
  basicsErrors,
  detailsErrors,
  splitAlternatives,
  splitTags,
  type AppFormValues,
} from "@/lib/app-validation";
import { AppIconTile } from "./AppCard";

const STEPS = ["Basics", "Details", "Media & review"] as const;

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

function extOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function validImage(file: File) {
  return !!MIME[extOf(file.name)] || Object.values(MIME).includes(file.type);
}

type Shot = { key: string; url: string; file: File | null; path: string | null };

const INPUT =
  "mt-1.5 h-11 w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 text-[14px] text-zinc-200 placeholder:text-[var(--muted)] outline-none focus:border-[var(--line-strong)]";
const AREA =
  "mt-1.5 w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 py-3 text-[14px] leading-6 text-zinc-200 placeholder:text-[var(--muted)] outline-none focus:border-[var(--line-strong)]";
const LABEL = "block text-[12px] font-semibold text-[var(--silver)]";

export function AppWizard({
  existing,
  feeLabel,
}: {
  existing?: AppOwnerRecord;
  feeLabel: string;
}) {
  const editing = !!existing;
  const [values, setValues] = useState<AppFormValues>(
    existing
      ? {
          title: existing.values.title,
          tagline: existing.values.tagline,
          description: existing.values.description,
          category: existing.values.category,
          subcategory: existing.values.subcategory,
          tags: existing.values.tags,
          pricing: existing.values.pricing,
          pricingText: existing.values.pricingText,
          platforms: existing.values.platforms,
          alternatives: existing.values.alternatives,
          license: existing.values.license,
          websiteUrl: existing.values.websiteUrl,
          githubRepo: existing.values.githubRepo,
          discountCode: existing.values.discountCode,
          isAiNative: existing.values.isAiNative,
          isSelfHosted: existing.values.isSelfHosted,
          isComingSoon: existing.values.isComingSoon,
        }
      : EMPTY_APP_FORM,
  );
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [rights, setRights] = useState(false);
  const [icon, setIcon] = useState<{
    url: string | null;
    file: File | null;
    path: string | null;
  }>({
    url: existing?.icon_url ?? null,
    file: null,
    path: existing?.icon_path ?? null,
  });
  const [shots, setShots] = useState<Shot[]>(
    existing
      ? existing.screenshot_paths.map((path, index) => ({
          key: path,
          url: existing.screenshot_urls[index] ?? "",
          file: null,
          path,
        }))
      : [],
  );

  const iconInputRef = useRef<HTMLInputElement>(null);
  const shotInputRef = useRef<HTMLInputElement>(null);
  const blobUrls = useRef(new Set<string>());

  useEffect(() => {
    const set = blobUrls.current;
    return () => {
      set.forEach((url) => URL.revokeObjectURL(url));
      set.clear();
    };
  }, []);

  function makeUrl(file: File) {
    const url = URL.createObjectURL(file);
    blobUrls.current.add(url);
    return url;
  }

  function releaseUrl(url: string | null) {
    if (url && blobUrls.current.has(url)) {
      URL.revokeObjectURL(url);
      blobUrls.current.delete(url);
    }
  }

  function update<K extends keyof AppFormValues>(field: K, value: AppFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function togglePlatform(platform: string) {
    setValues((current) => ({
      ...current,
      platforms: current.platforms.includes(platform)
        ? current.platforms.filter((entry) => entry !== platform)
        : [...current.platforms, platform].slice(0, PLATFORM_VALUES.length),
    }));
  }

  function errorsForStep(index: number): string[] {
    if (index === 0) return basicsErrors(values);
    if (index === 1) return detailsErrors(values);
    const errors: string[] = [
      ...basicsErrors(values),
      ...detailsErrors(values),
    ];
    if (!icon.file && !icon.path) errors.push("Upload an app icon.");
    if (shots.length < APP_LIMITS.screenshotsMin) errors.push("Add at least one screenshot.");
    if (shots.length > APP_LIMITS.screenshotsMax) {
      errors.push(`Maximum ${APP_LIMITS.screenshotsMax} screenshots.`);
    }
    if (!rights) errors.push("Confirm that you own the rights to this app.");
    return errors;
  }

  function goNext() {
    const errors = errorsForStep(step);
    if (errors.length > 0) {
      setError(errors[0]);
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function pickIcon(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError("");
    if (!validImage(file)) {
      setError("Icon must be JPG, PNG or WebP.");
      return;
    }
    if (file.size > UPLOAD_LIMITS.iconBytes) {
      setError("Icon must be under 2MB.");
      return;
    }
    releaseUrl(icon.url);
    setIcon({ url: makeUrl(file), file, path: null });
    if (iconInputRef.current) iconInputRef.current.value = "";
  }

  function pickScreenshots(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    const room = APP_LIMITS.screenshotsMax - shots.length;
    if (room <= 0) {
      setError(`Maximum ${APP_LIMITS.screenshotsMax} screenshots.`);
      return;
    }
    const selected = Array.from(files).slice(0, room);
    if (files.length > room) {
      setError(`Only ${room} more screenshot${room === 1 ? "" : "s"} can be added.`);
    }
    const additions: Shot[] = [];
    for (const file of selected) {
      if (!validImage(file)) {
        setError("Screenshots must be JPG, PNG or WebP.");
        return;
      }
      if (file.size > UPLOAD_LIMITS.screenshotBytes) {
        setError("Each screenshot must be under 5MB.");
        return;
      }
      additions.push({
        key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: makeUrl(file),
        file,
        path: null,
      });
    }
    setShots((current) => [...current, ...additions]);
    if (shotInputRef.current) shotInputRef.current.value = "";
  }

  function removeShot(key: string) {
    setShots((current) => {
      const target = current.find((shot) => shot.key === key);
      if (target?.file) releaseUrl(target.url);
      return current.filter((shot) => shot.key !== key);
    });
  }

  function moveShot(index: number, direction: -1 | 1) {
    setShots((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function submit() {
    if (busy) return;
    const errors = errorsForStep(2);
    if (errors.length > 0) {
      setError(errors[0]);
      return;
    }
    setBusy(true);
    setError("");
    const uploadedIcon: string[] = [];
    const uploadedShots: string[] = [];
    const newShotFiles = shots.filter((shot): shot is Shot & { file: File } => !!shot.file);

    try {
      setStage(editing ? "Preparing changes…" : "Preparing uploads…");
      const prepared = await prepareUpload({
        iconExt: icon.file ? extOf(icon.file.name) : undefined,
        screenshotExts: newShotFiles.map((shot) => extOf(shot.file.name)),
      });
      if ("error" in prepared) {
        setError(prepared.error);
        return;
      }
      const sb = supabaseBrowser();
      let iconPath = icon.path ?? existing?.icon_path ?? "";

      if (icon.file) {
        if (!prepared.icon) throw new Error("Could not prepare the icon upload.");
        setStage("Uploading icon…");
        const upload = await sb.storage
          .from("app-icons")
          .uploadToSignedUrl(prepared.icon.path, prepared.icon.token, icon.file, {
            contentType: MIME[extOf(icon.file.name)] ?? icon.file.type,
          });
        if (upload.error) throw new Error(upload.error.message);
        iconPath = prepared.icon.path;
        uploadedIcon.push(iconPath);
      }

      const uploadsByKey = new Map<string, string>();
      for (let index = 0; index < newShotFiles.length; index += 1) {
        const shot = newShotFiles[index];
        const target = prepared.screenshots[index];
        if (!target) throw new Error("Could not prepare a screenshot upload.");
        setStage(`Uploading screenshot ${index + 1} of ${newShotFiles.length}…`);
        const upload = await sb.storage
          .from("app-screenshots")
          .uploadToSignedUrl(target.path, target.token, shot.file, {
            contentType: MIME[extOf(shot.file.name)] ?? shot.file.type,
          });
        if (upload.error) throw new Error(upload.error.message);
        uploadsByKey.set(shot.key, target.path);
        uploadedShots.push(target.path);
      }

      const finalShots = shots
        .map((shot) => shot.path ?? uploadsByKey.get(shot.key) ?? null)
        .filter((path): path is string => !!path);
      if (finalShots.length === 0) throw new Error("Add at least one screenshot.");

      const formData = new FormData();
      appendAppForm(formData, values);
      formData.set("icon_path", iconPath);
      formData.set("screenshot_paths", finalShots.join(","));
      formData.set("rights", "on");

      if (editing && existing) {
        setStage("Saving changes…");
        formData.set("app_id", existing.id);
        const result = await updateApp(formData);
        if (result?.error) {
          setError(result.error);
          await discardUploads({ iconPath: uploadedIcon[0], screenshotPaths: uploadedShots });
        }
      } else {
        setStage("Saving draft…");
        const result = await createApp(formData);
        if (result?.error) {
          setError(result.error);
          await discardUploads({ iconPath: uploadedIcon[0], screenshotPaths: uploadedShots });
        }
      }
    } catch (cause) {
      const message = (cause as Error).message || "Upload failed.";
      if (!message.includes("NEXT_REDIRECT")) {
        setError(message);
        if (uploadedIcon.length > 0 || uploadedShots.length > 0) {
          await discardUploads({ iconPath: uploadedIcon[0], screenshotPaths: uploadedShots });
        }
      }
    } finally {
      setBusy(false);
      setStage("");
    }
  }

  return (
    <div>
      <nav aria-label="Listing steps" className="flex flex-wrap gap-1.5">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              setError("");
              setStep(index);
            }}
            aria-current={index === step ? "step" : undefined}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              index === step
                ? "border-white/25 bg-white/[0.08] text-zinc-100"
                : "border-white/[0.08] text-zinc-400 hover:text-zinc-300"
            }`}
          >
            <span className="grid h-4 w-4 place-items-center rounded-full border border-current text-[9px]">
              {index < step ? <Check className="h-2.5 w-2.5" aria-hidden /> : index + 1}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[#0a0a0a] p-4 sm:p-5">
        {step === 0 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="app-title" className={LABEL}>App name</label>
                <input
                  id="app-title"
                  value={values.title}
                  onChange={(event) => update("title", event.target.value)}
                  maxLength={APP_LIMITS.titleMax}
                  placeholder="e.g. Ledger"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="app-category" className={LABEL}>Category</label>
                <select
                  id="app-category"
                  value={values.category}
                  onChange={(event) => update("category", event.target.value)}
                  className={INPUT}
                >
                  <option value="">Choose a category</option>
                  {INTERESTS.map((interest) => (
                    <option key={interest.slug} value={interest.slug}>
                      {interest.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="app-subcategory" className={LABEL}>Subcategory</label>
                <input
                  id="app-subcategory"
                  value={values.subcategory}
                  onChange={(event) => update("subcategory", event.target.value)}
                  placeholder="e.g. Notes"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="app-tags" className={LABEL}>Tags</label>
                <input
                  id="app-tags"
                  value={values.tags}
                  onChange={(event) => update("tags", event.target.value)}
                  placeholder="productivity, api, cli"
                  className={INPUT}
                />
              </div>
            </div>
            <div>
              <label htmlFor="app-tagline" className={LABEL}>Tagline</label>
              <input
                id="app-tagline"
                value={values.tagline}
                onChange={(event) => update("tagline", event.target.value)}
                maxLength={APP_LIMITS.taglineMax}
                placeholder="One clear sentence about what it does"
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="app-description" className={LABEL}>Description</label>
              <textarea
                id="app-description"
                value={values.description}
                onChange={(event) => update("description", event.target.value)}
                maxLength={APP_LIMITS.descriptionMax}
                rows={5}
                placeholder="What it does, the problem it solves, and what makes it different."
                className={AREA}
              />
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="app-website" className={LABEL}>Website URL</label>
                <input
                  id="app-website"
                  value={values.websiteUrl}
                  onChange={(event) => update("websiteUrl", event.target.value)}
                  placeholder="https://yourapp.com"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="app-github" className={LABEL}>GitHub repository</label>
                <input
                  id="app-github"
                  value={values.githubRepo}
                  onChange={(event) => update("githubRepo", event.target.value)}
                  placeholder="https://github.com/you/project"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="app-pricing" className={LABEL}>Pricing model</label>
                <select
                  id="app-pricing"
                  value={values.pricing}
                  onChange={(event) => update("pricing", event.target.value)}
                  className={INPUT}
                >
                  <option value="">Choose pricing</option>
                  {PRICING_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="app-pricing-text" className={LABEL}>Pricing shown on card</label>
                <input
                  id="app-pricing-text"
                  value={values.pricingText}
                  onChange={(event) => update("pricingText", event.target.value)}
                  placeholder="e.g. Free or $9/mo"
                  className={INPUT}
                />
              </div>
              <div>
                <label htmlFor="app-license" className={LABEL}>License</label>
                <select
                  id="app-license"
                  value={values.license}
                  onChange={(event) => update("license", event.target.value)}
                  className={INPUT}
                >
                  <option value="">Choose a license</option>
                  {LICENSE_SUGGESTIONS.map((license) => (
                    <option key={license} value={license}>
                      {license}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="app-discount" className={LABEL}>Discount code</label>
                <input
                  id="app-discount"
                  value={values.discountCode}
                  onChange={(event) => update("discountCode", event.target.value)}
                  placeholder="Optional"
                  className={INPUT}
                />
              </div>
            </div>
            <fieldset>
              <legend className={LABEL}>Platforms</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((platform) => {
                  const active = values.platforms.includes(platform.value);
                  return (
                    <button
                      key={platform.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => togglePlatform(platform.value)}
                      className={`min-h-[38px] rounded-full px-3.5 text-[13px] font-semibold transition ${
                        active ? "bg-white text-zinc-950" : "bg-[var(--surface-3)] text-[var(--silver)] hover:text-white"
                      }`}
                    >
                      {platform.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div>
              <label htmlFor="app-alternatives" className={LABEL}>
                Alternative to <span className="font-normal text-[var(--muted)]">(up to 3, comma separated)</span>
              </label>
              <input
                id="app-alternatives"
                value={values.alternatives}
                onChange={(event) => update("alternatives", event.target.value)}
                placeholder="Notion, Trello"
                className={INPUT}
              />
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                {splitAlternatives(values.alternatives).length}/3 selected · {splitTags(values.tags).length} tag(s)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["isAiNative", "AI-native"],
                  ["isSelfHosted", "Self-hosted"],
                  ["isComingSoon", "Coming soon"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-2xl bg-black/30 px-4 text-[13px] font-semibold text-zinc-100"
                >
                  <input
                    type="checkbox"
                    checked={values[key]}
                    onChange={(event) => update(key, event.target.checked)}
                    className="h-4 w-4 accent-zinc-100"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <div>
              <span className={LABEL}>App icon</span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {icon.url ? (
                  <span className="relative inline-flex h-16 w-16 shrink-0">
                    <AppIconTile app={{ title: values.title || "App", icon_url: icon.url }} size={64} />
                  </span>
                ) : (
                  <span className="relative inline-flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]">
                    <ImagePlus className="h-5 w-5 text-zinc-400" aria-hidden />
                  </span>
                )}
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Upload app icon"
                  onChange={(event) => pickIcon(event.target.files)}
                />
                <button
                  type="button"
                  onClick={() => iconInputRef.current?.click()}
                  className="rounded-full border border-[var(--line-strong)] px-4 py-2 text-[13px] font-bold text-zinc-200 hover:bg-white/[0.04]"
                >
                  {icon.url ? "Replace icon" : "Choose icon"}
                </button>
                <p className="text-[11px] text-[var(--muted)]">JPG, PNG or WebP · max 2MB</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <span className={LABEL}>Screenshots</span>
                <span className="text-[11px] text-[var(--muted)]">
                  {shots.length}/{APP_LIMITS.screenshotsMax}
                </span>
              </div>
              <input
                ref={shotInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                aria-label="Upload screenshots"
                onChange={(event) => pickScreenshots(event.target.files)}
              />
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {shots.map((shot, index) => (
                  <div
                    key={shot.key}
                    className="group relative aspect-[16/10] overflow-hidden rounded-xl border border-white/[0.1] bg-black"
                  >
                    {shot.url ? (
                      <Image
                        src={shot.url}
                        alt={`Screenshot ${index + 1}`}
                        fill
                        unoptimized
                        sizes="(min-width: 640px) 200px, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-xs text-zinc-400">
                        Screenshot {index + 1}
                      </span>
                    )}
                    {index === 0 ? (
                      <span className="absolute left-2 top-2 rounded-full bg-black/80 px-2 py-0.5 text-[10px] text-zinc-300">
                        Cover
                      </span>
                    ) : null}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1">
                      {index > 0 ? (
                        <button
                          type="button"
                          aria-label={`Move screenshot ${index + 1} earlier`}
                          onClick={() => moveShot(index, -1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-zinc-100 hover:bg-black"
                        >
                          <ArrowLeft size={13} aria-hidden />
                        </button>
                      ) : null}
                      {index < shots.length - 1 ? (
                        <button
                          type="button"
                          aria-label={`Move screenshot ${index + 1} later`}
                          onClick={() => moveShot(index, 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-zinc-100 hover:bg-black"
                        >
                          <ArrowRight size={13} aria-hidden />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`Remove screenshot ${index + 1}`}
                        onClick={() => removeShot(shot.key)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/80 text-red-300 hover:bg-black"
                      >
                        <Trash2 size={13} aria-hidden />
                      </button>
                    </div>
                  </div>
                ))}
                {shots.length < APP_LIMITS.screenshotsMax ? (
                  <button
                    type="button"
                    onClick={() => shotInputRef.current?.click()}
                    className="flex aspect-[16/10] items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--line-strong)] bg-black/20 text-[13px] font-semibold text-[var(--silver)] hover:border-zinc-300 hover:text-white"
                  >
                    <ImagePlus size={16} aria-hidden /> Add screenshot
                  </button>
                ) : null}
              </div>
              <p className="mt-2 text-[11px] text-[var(--muted)]">
                Minimum 1, maximum 3. Reorder with the arrows; the first image is the cover.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-black/30 px-4 py-3 text-[13px] leading-relaxed text-[var(--silver)]">
              <input
                type="checkbox"
                checked={rights}
                onChange={(event) => setRights(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-zinc-100"
              />
              I own the rights to this app and the uploaded images, and the details entered are accurate.
            </label>

            <div className="rounded-2xl bg-black/30 px-4 py-3 text-[13px] leading-relaxed text-[var(--silver)]">
              {editing
                ? "Saving keeps this listing private until paid unless it is already live."
                : `After submitting, this app is visible only in My Apps until you pay the one-time ${feeLabel} fee. Once paid it goes live immediately.`}
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-4 text-[13px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}
        {stage ? (
          <p className="mt-3 inline-flex items-center gap-2 text-[12px] font-semibold text-[var(--muted)]">
            <Loader2 size={13} className="animate-spin" aria-hidden /> {stage}
          </p>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => {
              setError("");
              setStep((current) => Math.max(current - 1, 0));
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-5 text-[13px] font-bold text-zinc-100 hover:bg-zinc-700"
          >
            <ArrowLeft size={14} aria-hidden /> Back
          </button>
        ) : null}
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={goNext}
            className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-6 text-[14px] font-bold text-zinc-950 hover:bg-zinc-200"
          >
            Next <ArrowRight size={14} aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 text-[14px] font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-60"
          >
            {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Check size={14} aria-hidden />}
            {editing ? "Save listing" : "Submit app"}
          </button>
        )}
      </div>
    </div>
  );
}
