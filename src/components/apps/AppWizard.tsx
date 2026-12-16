"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { AppProfile, type AppProfileData } from "@/components/apps/AppProfile";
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
  categoryLabel,
  platformLabel,
  pricingLabel,
} from "@/lib/app-fields";
import {
  EMPTY_APP_FORM,
  appendAppForm,
  basicsErrors,
  detailsErrors,
  normalizeHttpUrl,
  showcaseErrors,
  splitAlternatives,
  splitFeatures,
  splitTags,
  type AppFormValues,
} from "@/lib/app-validation";
import { cn } from "@/lib/cn";

const STEPS = ["Basics", "Showcase", "Details", "Review"] as const;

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

async function imageSize(file: File): Promise<{ width: number; height: number } | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("decode"));
      image.src = url;
    });
    return { width: image.naturalWidth, height: image.naturalHeight };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Shot = { key: string; url: string; file: File | null; path: string | null };

const INPUT =
  "h-10 w-full rounded-lg border border-white/[0.1] bg-black px-3 text-sm text-zinc-200 placeholder:text-zinc-400 focus:border-white/30 focus:outline-none";
const AREA =
  "w-full rounded-lg border border-white/[0.1] bg-black px-3 py-2.5 text-sm leading-6 text-zinc-200 placeholder:text-zinc-400 focus:border-white/30 focus:outline-none";
const LABEL = "block text-xs font-medium text-zinc-400";
const HINT = "mt-1 text-[11px] leading-4 text-zinc-400";

export function AppWizard({
  existing,
  feeLabel,
}: {
  existing?: AppOwnerRecord;
  feeLabel: string;
}) {
  const editing = !!existing;
  const [values, setValues] = useState<AppFormValues>(
    existing ? existing.values : EMPTY_APP_FORM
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
      : []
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
    const errors: string[] = [];
    if (index === 0) {
      errors.push(...basicsErrors(values));
      if (!icon.file && !icon.path) errors.push("Add an app icon.");
    }
    if (index === 1) {
      errors.push(...showcaseErrors(values));
      if (shots.length < APP_LIMITS.screenshotsMin) errors.push("Add at least one screenshot.");
      if (shots.length > APP_LIMITS.screenshotsMax) {
        errors.push(`Maximum ${APP_LIMITS.screenshotsMax} screenshots.`);
      }
    }
    if (index === 2) {
      errors.push(...detailsErrors(values));
    }
    if (index === 3) {
      errors.push(
        ...basicsErrors(values),
        ...showcaseErrors(values),
        ...detailsErrors(values)
      );
      if (!icon.file && !icon.path) errors.push("Add an app icon.");
      if (shots.length < APP_LIMITS.screenshotsMin) errors.push("Add at least one screenshot.");
      if (!rights) errors.push("Confirm that you own the rights to this app.");
    }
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

  function goBack() {
    setError("");
    setStep((current) => Math.max(current - 1, 0));
  }

  async function pickIcon(files: FileList | null) {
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
    const size = await imageSize(file);
    if (!size) {
      setError("That icon could not be read. Try another image.");
      return;
    }
    if (
      size.width < UPLOAD_LIMITS.iconMinPx ||
      size.height < UPLOAD_LIMITS.iconMinPx
    ) {
      setError(`Icon must be at least ${UPLOAD_LIMITS.iconMinPx}×${UPLOAD_LIMITS.iconMinPx}px.`);
      return;
    }
    if (Math.abs(size.width - size.height) / Math.max(size.width, size.height) > 0.02) {
      setError("Icon must be square.");
      return;
    }
    releaseUrl(icon.url);
    setIcon({ url: makeUrl(file), file, path: null });
    if (iconInputRef.current) iconInputRef.current.value = "";
  }

  async function pickScreenshots(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    const room = APP_LIMITS.screenshotsMax - shots.length;
    if (room <= 0) {
      setError(`Maximum ${APP_LIMITS.screenshotsMax} screenshots.`);
      return;
    }
    const selected = Array.from(files).slice(0, room);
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
      const size = await imageSize(file);
      if (!size) {
        setError("A screenshot could not be read. Try another image.");
        return;
      }
      if (size.width < UPLOAD_LIMITS.screenshotMinWidth) {
        setError(`Screenshots must be at least ${UPLOAD_LIMITS.screenshotMinWidth}px wide.`);
        return;
      }
      additions.push({
        key: crypto.randomUUID(),
        url: makeUrl(file),
        file,
        path: null,
      });
    }

    if (files.length > room) {
      setError(`Only ${room} more screenshot${room === 1 ? "" : "s"} can be added.`);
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

  async function submit() {
    if (busy) return;
    const errors = errorsForStep(3);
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
      const iconExt = icon.file ? extOf(icon.file.name) : undefined;
      const prepared = await prepareUpload({
        iconExt,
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
      for (let index = 0; index < newShotFiles.length; index++) {
        const shot = newShotFiles[index];
        const target = prepared.screenshots[index];
        if (!target) throw new Error("Could not prepare a screenshot upload.");
        setStage(
          `Uploading screenshot ${index + 1} of ${newShotFiles.length}…`
        );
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
          await discardUploads({
            iconPath: uploadedIcon[0],
            screenshotPaths: uploadedShots,
          });
        }
      } else {
        setStage("Saving draft…");
        const result = await createApp(formData);
        if (result?.error) {
          setError(result.error);
          await discardUploads({
            iconPath: uploadedIcon[0],
            screenshotPaths: uploadedShots,
          });
        }
      }
    } catch (cause) {
      const message = (cause as Error).message || "Upload failed.";
      if (!message.includes("NEXT_REDIRECT")) {
        setError(message);
        if (uploadedIcon.length > 0 || uploadedShots.length > 0) {
          await discardUploads({
            iconPath: uploadedIcon[0],
            screenshotPaths: uploadedShots,
          });
        }
      }
    } finally {
      setBusy(false);
      setStage("");
    }
  }

  const previewShots = shots.map((shot) => shot.url).filter(Boolean);
  const previewApp: AppProfileData = {
    id: existing?.id ?? "preview",
    slug: existing?.slug ?? null,
    title: values.title.trim() || "Your app name",
    tagline: values.tagline.trim() || null,
    description: values.description.trim() || null,
    category: values.category || null,
    tags: splitTags(values.tags),
    pricing: values.pricing || null,
    platforms: values.platforms,
    icon_url: icon.url,
    screenshots: previewShots,
    key_features: splitFeatures(values.keyFeatures),
    built_for: values.builtFor.trim() || null,
    alternatives: splitAlternatives(values.alternatives),
    license: values.license.trim() || null,
    website_url: normalizeHttpUrl(values.websiteUrl).url,
    repo_url: normalizeHttpUrl(values.repoUrl).url,
    docs_url: normalizeHttpUrl(values.docsUrl).url,
    developer_bio: values.developerBio.trim() || null,
    contact_email: values.contactEmail.trim() || null,
    author: "You",
    author_username: null,
    uploader_id: null,
    created_at: "",
    updated_at: "",
    repo_stars: null,
    repo_language: null,
    repo_pushed_at: null,
    repo_synced_at: null,
  };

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
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
              index === step
                ? "border-white/25 bg-white/[0.08] text-zinc-100"
                : "border-white/[0.08] text-zinc-400 hover:text-zinc-300"
            )}
          >
            <span className="grid h-4 w-4 place-items-center rounded-full border border-current text-[9px]">
              {index < step ? <Check className="h-2.5 w-2.5" aria-hidden /> : index + 1}
            </span>
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-5 sm:p-6">
            {step === 0 ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium tracking-[-0.02em]">The basics</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Name the app, say what it does, and place it in a category.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="app-title" className={LABEL}>
                      App name
                    </label>
                    <input
                      id="app-title"
                      value={values.title}
                      onChange={(event) => update("title", event.target.value)}
                      maxLength={APP_LIMITS.titleMax}
                      placeholder="e.g. Ledger"
                      className={cn(INPUT, "mt-1.5")}
                    />
                    <p className={HINT}>
                      {values.title.length}/{APP_LIMITS.titleMax}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="app-category" className={LABEL}>
                      Category
                    </label>
                    <select
                      id="app-category"
                      value={values.category}
                      onChange={(event) => update("category", event.target.value)}
                      className={cn(INPUT, "mt-1.5")}
                    >
                      <option value="">Choose a category</option>
                      {INTERESTS.map((interest) => (
                        <option key={interest.slug} value={interest.slug}>
                          {interest.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="app-tagline" className={LABEL}>
                    Tagline
                  </label>
                  <input
                    id="app-tagline"
                    value={values.tagline}
                    onChange={(event) => update("tagline", event.target.value)}
                    maxLength={APP_LIMITS.taglineMax}
                    placeholder="One clear sentence about what it does"
                    className={cn(INPUT, "mt-1.5")}
                  />
                  <p className={HINT}>
                    {values.tagline.length}/{APP_LIMITS.taglineMax} · shown under the name
                  </p>
                </div>

                <div>
                  <label htmlFor="app-description" className={LABEL}>
                    Description
                  </label>
                  <textarea
                    id="app-description"
                    value={values.description}
                    onChange={(event) => update("description", event.target.value)}
                    maxLength={APP_LIMITS.descriptionMax}
                    rows={8}
                    placeholder="What it does, the problem it solves, and what makes it different."
                    className={cn(AREA, "mt-1.5")}
                  />
                  <p className={HINT}>
                    {values.description.length}/{APP_LIMITS.descriptionMax} · at least{" "}
                    {APP_LIMITS.descriptionMin} characters
                  </p>
                </div>

                <div>
                  <label htmlFor="app-tags" className={LABEL}>
                    Tags
                  </label>
                  <input
                    id="app-tags"
                    value={values.tags}
                    onChange={(event) => update("tags", event.target.value)}
                    placeholder="productivity, api, cli"
                    className={cn(INPUT, "mt-1.5")}
                  />
                  <p className={HINT}>Comma separated, up to {APP_LIMITS.tagsMax}.</p>
                </div>

                <div>
                  <span className={LABEL}>App icon</span>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <span className="relative h-16 w-16 overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]">
                      {icon.url ? (
                        <Image
                          src={icon.url}
                          alt=""
                          fill
                          unoptimized
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <ImagePlus
                          className="absolute inset-0 m-auto h-5 w-5 text-zinc-400"
                          aria-hidden
                        />
                      )}
                    </span>
                    <input
                      ref={iconInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(event) => pickIcon(event.target.files)}
                    />
                    <button
                      type="button"
                      onClick={() => iconInputRef.current?.click()}
                      className="btn-pill border border-white/[0.14] px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/[0.04]"
                    >
                      {icon.url ? "Replace icon" : "Choose icon"}
                    </button>
                    <p className={cn(HINT, "mt-0 max-w-sm")}>
                      JPG, PNG or WebP. Square, at least 256×256px, max 2MB.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium tracking-[-0.02em]">Show the work</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Screenshots carry most of the first impression. The first image is the cover.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className={LABEL}>Screenshots</span>
                    <span className="text-[11px] text-zinc-400">
                      {shots.length}/{APP_LIMITS.screenshotsMax}
                    </span>
                  </div>
                  <input
                    ref={shotInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(event) => pickScreenshots(event.target.files)}
                  />
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {shots.map((shot, index) => (
                      <div
                        key={shot.key}
                        className="group relative aspect-[16/10] overflow-hidden rounded-lg border border-white/[0.1] bg-black"
                      >
                        {shot.url ? (
                          <Image
                            src={shot.url}
                            alt=""
                            fill
                            unoptimized
                            sizes="(min-width: 640px) 280px, 100vw"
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
                        <button
                          type="button"
                          onClick={() => removeShot(shot.key)}
                          aria-label={`Remove screenshot ${index + 1}`}
                          className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full border border-white/20 bg-black/80 text-zinc-300 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                    ))}
                    {shots.length < APP_LIMITS.screenshotsMax ? (
                      <button
                        type="button"
                        onClick={() => shotInputRef.current?.click()}
                        className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/[0.14] bg-black text-zinc-400 transition-colors hover:border-white/30 hover:text-zinc-300"
                      >
                        <Plus className="h-5 w-5" aria-hidden />
                        <span className="text-xs">Add screenshot</span>
                      </button>
                    ) : null}
                  </div>
                  <p className={HINT}>
                    16:10 recommended, at least 1200px wide, max 5MB each. Up to{" "}
                    {APP_LIMITS.screenshotsMax}.
                  </p>
                </div>

                <div>
                  <label htmlFor="app-features" className={LABEL}>
                    Key features
                  </label>
                  <textarea
                    id="app-features"
                    value={values.keyFeatures}
                    onChange={(event) => update("keyFeatures", event.target.value)}
                    rows={6}
                    placeholder={"One feature per line\nWorks offline\nExports to CSV\nNo account required"}
                    className={cn(AREA, "mt-1.5")}
                  />
                  <p className={HINT}>
                    {splitFeatures(values.keyFeatures).length}/{APP_LIMITS.keyFeaturesMax} · add{" "}
                    {APP_LIMITS.keyFeaturesMin}–{APP_LIMITS.keyFeaturesMax}, one per line.
                  </p>
                </div>

                <div>
                  <label htmlFor="app-built-for" className={LABEL}>
                    Built for <span className="font-normal text-zinc-400">(optional)</span>
                  </label>
                  <input
                    id="app-built-for"
                    value={values.builtFor}
                    onChange={(event) => update("builtFor", event.target.value)}
                    maxLength={APP_LIMITS.builtForMax}
                    placeholder="e.g. Solo founders who invoice in multiple currencies"
                    className={cn(INPUT, "mt-1.5")}
                  />
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium tracking-[-0.02em]">Details</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Pricing, platforms and the links people need to try it.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="app-pricing" className={LABEL}>
                      Pricing
                    </label>
                    <select
                      id="app-pricing"
                      value={values.pricing}
                      onChange={(event) => update("pricing", event.target.value)}
                      className={cn(INPUT, "mt-1.5")}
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
                    <label htmlFor="app-license" className={LABEL}>
                      License <span className="font-normal text-zinc-400">(optional)</span>
                    </label>
                    <input
                      id="app-license"
                      value={values.license}
                      onChange={(event) => update("license", event.target.value)}
                      list="license-options"
                      maxLength={40}
                      placeholder="MIT"
                      className={cn(INPUT, "mt-1.5")}
                    />
                    <datalist id="license-options">
                      {LICENSE_SUGGESTIONS.map((license) => (
                        <option key={license} value={license} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <fieldset>
                  <legend className={LABEL}>Platforms</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PLATFORM_OPTIONS.map((option) => {
                      const checked = values.platforms.includes(option.value);
                      return (
                        <label
                          key={option.value}
                          className={cn(
                            "cursor-pointer rounded-full border px-3 py-1.5 text-xs transition-colors",
                            checked
                              ? "border-white/25 bg-white/[0.08] text-zinc-100"
                              : "border-white/[0.08] text-zinc-400 hover:text-zinc-300"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePlatform(option.value)}
                            className="sr-only"
                          />
                          {option.label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="app-website" className={LABEL}>
                      Website <span className="font-normal text-zinc-400">(https)</span>
                    </label>
                    <input
                      id="app-website"
                      value={values.websiteUrl}
                      onChange={(event) => update("websiteUrl", event.target.value)}
                      inputMode="url"
                      placeholder="https://example.com"
                      className={cn(INPUT, "mt-1.5")}
                    />
                  </div>
                  <div>
                    <label htmlFor="app-repo" className={LABEL}>
                      Repository <span className="font-normal text-zinc-400">(https)</span>
                    </label>
                    <input
                      id="app-repo"
                      value={values.repoUrl}
                      onChange={(event) => update("repoUrl", event.target.value)}
                      inputMode="url"
                      placeholder="https://github.com/you/app"
                      className={cn(INPUT, "mt-1.5")}
                    />
                  </div>
                </div>
                <p className={cn(HINT, "mt-0")}>
                  Add at least one. GitHub repositories get stars, language and last-push
                  metadata when saved.
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="app-docs" className={LABEL}>
                      Documentation <span className="font-normal text-zinc-400">(optional)</span>
                    </label>
                    <input
                      id="app-docs"
                      value={values.docsUrl}
                      onChange={(event) => update("docsUrl", event.target.value)}
                      inputMode="url"
                      placeholder="https://docs.example.com"
                      className={cn(INPUT, "mt-1.5")}
                    />
                  </div>
                  <div>
                    <label htmlFor="app-email" className={LABEL}>
                      Contact email <span className="font-normal text-zinc-400">(optional)</span>
                    </label>
                    <input
                      id="app-email"
                      value={values.contactEmail}
                      onChange={(event) => update("contactEmail", event.target.value)}
                      inputMode="email"
                      placeholder="you@example.com"
                      className={cn(INPUT, "mt-1.5")}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="app-alternatives" className={LABEL}>
                    Open alternative to <span className="font-normal text-zinc-400">(optional)</span>
                  </label>
                  <input
                    id="app-alternatives"
                    value={values.alternatives}
                    onChange={(event) => update("alternatives", event.target.value)}
                    placeholder="Notion, Evernote"
                    className={cn(INPUT, "mt-1.5")}
                  />
                  <p className={HINT}>Up to {APP_LIMITS.alternativesMax}, comma separated.</p>
                </div>

                <div>
                  <label htmlFor="app-bio" className={LABEL}>
                    About the maker <span className="font-normal text-zinc-400">(optional)</span>
                  </label>
                  <textarea
                    id="app-bio"
                    value={values.developerBio}
                    onChange={(event) => update("developerBio", event.target.value)}
                    rows={3}
                    maxLength={APP_LIMITS.developerBioMax}
                    placeholder="A short note about you and why you built this."
                    className={cn(AREA, "mt-1.5")}
                  />
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium tracking-[-0.02em]">Check it once</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Every line below is what visitors will see. The full preview is underneath.
                  </p>
                </div>

                <ul className="grid gap-2 sm:grid-cols-2">
                  <ChecklistItem ok={values.title.trim().length >= APP_LIMITS.titleMin}>
                    Name and category
                  </ChecklistItem>
                  <ChecklistItem ok={values.tagline.trim().length >= APP_LIMITS.taglineMin}>
                    Tagline
                  </ChecklistItem>
                  <ChecklistItem
                    ok={values.description.trim().length >= APP_LIMITS.descriptionMin}
                  >
                    Description
                  </ChecklistItem>
                  <ChecklistItem ok={!!icon.file || !!icon.path}>App icon</ChecklistItem>
                  <ChecklistItem ok={shots.length >= 1}>
                    {shots.length} screenshot{shots.length === 1 ? "" : "s"}
                  </ChecklistItem>
                  <ChecklistItem ok={splitFeatures(values.keyFeatures).length >= 3}>
                    Key features
                  </ChecklistItem>
                  <ChecklistItem ok={!!values.pricing}>Pricing</ChecklistItem>
                  <ChecklistItem ok={values.platforms.length > 0}>Platforms</ChecklistItem>
                  <ChecklistItem ok={!!normalizeHttpUrl(values.websiteUrl).url || !!normalizeHttpUrl(values.repoUrl).url}>
                    Website or repository
                  </ChecklistItem>
                  <ChecklistItem ok={values.category.length > 0}>Category</ChecklistItem>
                </ul>

                <div className="rounded-lg border border-white/[0.08] bg-black p-4 text-xs leading-5 text-zinc-400">
                  {editing
                    ? "Saving keeps the listing in its current state. Published listings stay live and you are not charged again."
                    : `Publishing costs ${feeLabel} once. Nothing is public and nothing is charged until payment clears. This step saves a private draft and opens the exact public preview.`}
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-5 text-zinc-400">
                  <input
                    type="checkbox"
                    checked={rights}
                    onChange={(event) => setRights(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-black"
                  />
                  I own the rights to this app and its images, and I accept the
                  DMCA/takedown policy.
                </label>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-400/[0.04] px-3 py-2 text-xs leading-5 text-red-300">
                {error}
              </p>
            ) : null}
            {busy && stage ? (
              <p className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                {stage}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
              <button
                type="button"
                onClick={goBack}
                disabled={step === 0 || busy}
                className="btn-pill inline-flex items-center gap-1.5 border border-white/[0.14] px-4 py-2 text-sm text-zinc-300 disabled:opacity-35"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                Back
              </button>
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={goNext}
                  disabled={busy}
                  className="btn-pill inline-flex items-center gap-1.5 bg-white px-5 py-2 text-sm font-medium text-black hover:bg-zinc-200"
                >
                  Continue
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="btn-pill inline-flex items-center gap-2 bg-white px-5 py-2 text-sm font-medium text-black hover:bg-zinc-200 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
                  {editing ? "Save changes" : "Save draft & preview"}
                </button>
              )}
            </div>
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-zinc-300">Listing preview</p>
              <Eye className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
            </div>

            <div className="mt-4 flex items-start gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]">
                {icon.url ? (
                  <Image
                    src={icon.url}
                    alt=""
                    fill
                    unoptimized
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <ImagePlus
                    className="absolute inset-0 m-auto h-5 w-5 text-zinc-700"
                    aria-hidden
                  />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-100">
                  {values.title.trim() || "Your app name"}
                </p>
                <p className="mt-1 line-clamp-3 text-xs leading-5 text-zinc-400">
                  {values.tagline.trim() || "Your tagline appears here."}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                {values.category ? categoryLabel(values.category) : "Category"}
              </span>
              <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                {values.pricing ? pricingLabel(values.pricing) : "Pricing"}
              </span>
              {values.platforms.length > 0 ? (
                <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                  {values.platforms.length} platform{values.platforms.length === 1 ? "" : "s"}
                </span>
              ) : null}
            </div>

            <div className="relative mt-4 aspect-[16/10] overflow-hidden rounded-lg border border-white/[0.08] bg-black">
              {previewShots[0] ? (
                <Image
                  src={previewShots[0]}
                  alt=""
                  fill
                  unoptimized
                  sizes="300px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-zinc-400">
                  <ImagePlus className="h-5 w-5" aria-hidden />
                  <span className="mt-1 text-[10px]">Cover screenshot</span>
                </div>
              )}
            </div>

            <dl className="mt-4 space-y-1.5 text-[11px]">
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">Screenshots</dt>
                <dd className="text-zinc-300">{shots.length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">Features</dt>
                <dd className="text-zinc-300">{splitFeatures(values.keyFeatures).length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-zinc-400">Links</dt>
                <dd className="truncate text-zinc-300">
                  {normalizeHttpUrl(values.websiteUrl).url
                    ? "Website"
                    : normalizeHttpUrl(values.repoUrl).url
                      ? "Repository"
                      : "None yet"}
                </dd>
              </div>
            </dl>

            <p className="mt-4 border-t border-white/[0.08] pt-3 text-[10px] leading-4 text-zinc-400">
              {editing
                ? "This is the same layout visitors see."
                : "Private until you pay. The saved draft opens the full public preview."}
            </p>
          </div>
        </aside>
      </div>

      {step === 3 ? (
        <section className="mt-10 border-t border-white/[0.08] pt-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-zinc-300">Full listing preview</h2>
            <span className="text-[11px] text-zinc-400">
              {platformsSummary(values.platforms)}
            </span>
          </div>
          <AppProfile app={previewApp} preview related={[]} />
        </section>
      ) : null}
    </div>
  );
}

function platformsSummary(platforms: string[]): string {
  if (platforms.length === 0) return "No platforms selected";
  return platforms.map(platformLabel).join(" · ");
}

function ChecklistItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-xs leading-5 text-zinc-400">
      <span
        className={cn(
          "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border",
          ok
            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
            : "border-white/15 text-transparent"
        )}
      >
        <Check className="h-2.5 w-2.5" aria-hidden />
      </span>
      {children}
    </li>
  );
}
