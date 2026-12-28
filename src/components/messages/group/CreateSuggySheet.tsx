"use client";

import { useState } from "react";
import { ChevronDown, Clock, ChevronsDown, ChevronsUp, Info, X } from "lucide-react";
import { SUGGY_RULES } from "@/lib/suggy";
import { MediaUploader } from "@/components/media/MediaUploader";
import { BottomSheet } from "./BottomSheet";
import {
  Honeycomb,
  OctFrame,
  SpiderWeb,
  parseHashtagInput,
} from "./group-ui";

export type CreateSuggyDraft = {
  title: string;
  description: string;
  hashtags: string[];
  durationHours: number;
  mediaPaths: string[];
};

export type CreateSuggyOutcome = { ok: true } | { ok: false; error: string };

const FIELD_CLS =
  "w-full rounded-[12px] border border-[rgba(235,235,235,0.38)] bg-[#101010] px-4 py-3.5 text-[15px] text-white";
const LABEL_CLS = "mb-2 block text-[14.5px] font-semibold text-white";
const DURATIONS = [24, 48, 72] as const;

export function CreateSuggySheet({
  groupName,
  userId,
  onClose,
  onSubmit,
}: {
  groupName: string;
  userId: string;
  onClose: () => void;
  onSubmit: (draft: CreateSuggyDraft) => Promise<CreateSuggyOutcome>;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("#ai #learning #buildinpublic");
  const [duration, setDuration] = useState<number>(48);
  const [mediaPaths, setMediaPaths] = useState<string[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsedTags = parseHashtagInput(tags);
  const trimmedTitle = title.trim();
  const trimmedBody = body.trim();
  const canPost =
    trimmedTitle.length > 0 && trimmedBody.length > 0 && !busy && !uploading;

  const submit = async () => {
    if (!canPost) return;
    setBusy(true);
    setError(null);
    const outcome = await onSubmit({
      title: trimmedTitle,
      description: trimmedBody,
      hashtags: parsedTags,
      durationHours: duration,
      mediaPaths,
    });
    if (!outcome.ok) {
      setError(outcome.error);
      setBusy(false);
    } else {
      setMediaPaths([]);
      setUploadKey((key) => key + 1);
    }
  };

  return (
    <BottomSheet
      kind="create"
      titleId="gc-create-title"
      onClose={onClose}
      busy={busy}
      footer={
        <button
          type="button"
          disabled={!canPost}
          onClick={() => void submit()}
          className="flex w-full items-center justify-center gap-2 rounded-full py-4 text-[16px] font-semibold transition-opacity active:scale-[0.99] disabled:cursor-not-allowed"
          style={
            canPost
              ? { background: "#ffffff", color: "#000000" }
              : { background: "#2a2a2a", color: "#737373" }
          }
        >
          {busy ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden
              />
              Posting…
            </>
          ) : (
            "Post to group vote"
          )}
        </button>
      }
    >
      <div className="relative">
        <Honeycomb
          from="right"
          className="pointer-events-none absolute -right-5 -top-3 h-28 w-56 opacity-30"
        />
        <div className="relative flex items-start gap-3.5">
          <OctFrame size={52} fill="#1d1d1d">
            <SpiderWeb size={30} className="text-white" />
          </OctFrame>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2
              id="gc-create-title"
              className="text-[26px] font-bold leading-tight text-white"
            >
              Create Signal
            </h2>
            <p className="mt-1 text-[13.5px] leading-snug text-[#a3a3a3]">
              Post a signal for your group to vote on.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close create signal"
            disabled={busy}
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative mt-6">
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <span className="text-[14.5px] font-semibold text-white">Images</span>
            <span className="text-[12.5px] text-[#a3a3a3]">
              {mediaPaths.length}/4 images · 10 MB each
            </span>
          </div>
          <MediaUploader
            key={uploadKey}
            userId={userId}
            variant="slots"
            disabled={busy}
            label="Add image"
            onChange={(paths) => {
              setMediaPaths(paths);
              if (error) setError(null);
            }}
            onBusyChange={setUploading}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="relative mt-4 rounded-[12px] border border-[rgba(248,113,113,0.4)] bg-[rgba(127,29,29,0.25)] px-3.5 py-2.5 text-[13px] text-[#fecaca]"
          >
            {error}
          </p>
        ) : null}

        <div className="relative mt-6 flex flex-col gap-5">
          <label className="block">
            <span className={LABEL_CLS}>Title</span>
            <input
              value={title}
              disabled={busy}
              maxLength={180}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Build AI agents for study groups"
              className={FIELD_CLS}
            />
          </label>
          <label className="block">
            <span className={LABEL_CLS}>What is the signal</span>
            <span className="relative block">
              <textarea
                value={body}
                disabled={busy}
                maxLength={SUGGY_RULES.maxBodyLength}
                onChange={(event) => {
                  setBody(event.target.value);
                  if (error) setError(null);
                }}
                rows={4}
                placeholder="Describe the idea, question or call to action..."
                className={`${FIELD_CLS} resize-none pr-14`}
              />
              <SpiderWeb
                size={54}
                strokeWidth={0.8}
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-white opacity-[0.14]"
              />
            </span>
          </label>
          <label className="block">
            <span className={LABEL_CLS}>Hashtags</span>
            <input
              value={tags}
              disabled={busy}
              onChange={(event) => setTags(event.target.value)}
              className={FIELD_CLS}
            />
          </label>
          <div>
            <span className={LABEL_CLS}>Post to</span>
            <div className="flex w-1/2 min-w-[170px] items-center gap-2.5 rounded-full border border-[rgba(235,235,235,0.38)] bg-[#101010] py-2 pl-2.5 pr-4 text-[14.5px] font-semibold text-white">
              <OctFrame size={28} fill="#202020">
                <SpiderWeb size={16} className="text-white" />
              </OctFrame>
              <span className="min-w-0 flex-1 truncate text-left">
                {groupName}
              </span>
              <ChevronDown
                size={17}
                className="shrink-0 text-[#a3a3a3]"
                aria-hidden
              />
            </div>
          </div>
          <div>
            <span className={LABEL_CLS}>Voting duration</span>
            <div className="flex gap-2.5">
              {DURATIONS.map((hours) => {
                const selected = duration === hours;
                return (
                  <button
                    key={hours}
                    type="button"
                    disabled={busy}
                    onClick={() => setDuration(hours)}
                    aria-pressed={selected}
                    className="rounded-full px-6 py-2.5 text-[14px] font-bold active:scale-95 disabled:opacity-60"
                    style={
                      selected
                        ? { background: "#ffffff", color: "#000000" }
                        : {
                            background: "transparent",
                            color: "#ffffff",
                            border: "1px solid rgba(235,235,235,0.38)",
                          }
                    }
                  >
                    {hours}h
                  </button>
                );
              })}
            </div>
          </div>
          <p className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#a3a3a3]">
            <Info size={17} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              It appears in Signals only if it passes{" "}
              <span className="font-bold text-white">
                {SUGGY_RULES.passThresholdPct} percent
              </span>
            </span>
          </p>

          <div>
            <div className="mb-2.5 flex items-baseline justify-between">
              <span className="text-[14.5px] font-semibold text-white">
                Preview
              </span>
              <span className="text-[12.5px] text-[#a3a3a3]">
                How it looks in chat
              </span>
            </div>
            <div className="relative overflow-hidden rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#151515] p-4">
              <SpiderWeb
                size={110}
                strokeWidth={0.7}
                className="pointer-events-none absolute -right-8 -top-8 text-white opacity-[0.1]"
              />
              <div className="relative flex gap-3">
                <OctFrame size={40} fill="#202020">
                  <SpiderWeb size={24} className="text-white" />
                </OctFrame>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#a3a3a3]">
                    Signals · {groupName}
                  </p>
                  <p className="mt-1.5 text-[16px] font-bold leading-snug text-white [overflow-wrap:anywhere]">
                    {trimmedTitle || "Your signal title"}
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#a3a3a3] [overflow-wrap:anywhere]">
                    {trimmedBody || "Add details members will vote on."}
                  </p>
                  {parsedTags.length > 0 ? (
                    <p className="mt-1.5 text-[12.5px] font-semibold text-white [overflow-wrap:anywhere]">
                      {parsedTags.join(" ")}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="relative mt-4 flex items-center gap-3 text-[12.5px] text-[#a3a3a3]">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} aria-hidden /> {duration}h left
                </span>
                <span>{SUGGY_RULES.passThresholdPct}% to pass</span>
                <span className="ml-auto flex items-center gap-1.5 rounded-full border border-[rgba(235,235,235,0.38)] px-3 py-1.5 font-bold text-white">
                  <ChevronsUp size={16} strokeWidth={3} aria-hidden /> Vote{" "}
                  <ChevronsDown size={16} strokeWidth={3} aria-hidden />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
