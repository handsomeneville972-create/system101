"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, PhoneOff, RefreshCw } from "lucide-react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
} from "@livekit/components-react";
import {
  ScreenSharePresets,
  VideoPresets,
  type RoomOptions,
} from "livekit-client";
import type {
  CallInviteeCandidate,
  CallSession,
  CallTokenResponse,
} from "@/lib/calls";
import { useCall } from "./CallProvider";
import { CallRoomStage, MinimizedCallPill } from "./CallRoomStage";

type QualityPresetKey = "360p" | "540p" | "720p" | "1080p";

function videoPresetKey(): QualityPresetKey {
  const raw = (process.env.NEXT_PUBLIC_CALL_VIDEO_QUALITY || "720p").toLowerCase();
  if (raw === "360p" || raw === "540p" || raw === "1080p") return raw;
  return "720p";
}

function roomOptionsFor(): RoomOptions {
  const key = videoPresetKey();
  const primary =
    key === "360p"
      ? VideoPresets.h360
      : key === "540p"
        ? VideoPresets.h540
        : key === "1080p"
          ? VideoPresets.h1080
          : VideoPresets.h720;
  const layers =
    key === "360p"
      ? [VideoPresets.h180]
      : key === "540p"
        ? [VideoPresets.h180, VideoPresets.h360]
        : key === "1080p"
          ? [VideoPresets.h180, VideoPresets.h720]
          : [VideoPresets.h180, VideoPresets.h360];
  return {
    adaptiveStream: true,
    dynacast: true,
    stopLocalTrackOnUnpublish: true,
    disconnectOnPageLeave: true,
    audioCaptureDefaults: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      voiceIsolation: true,
    },
    videoCaptureDefaults: {
      resolution: primary.resolution,
    },
    publishDefaults: {
      simulcast: true,
      videoEncoding: {
        maxBitrate: primary.encoding.maxBitrate,
        maxFramerate: primary.encoding.maxFramerate ?? 30,
      },
      videoSimulcastLayers: layers,
      screenShareEncoding: ScreenSharePresets.h1080fps15.encoding,
      screenShareSimulcastLayers: [
        ScreenSharePresets.h360fps15,
        ScreenSharePresets.h720fps15,
      ],
      dtx: true,
      red: true,
      stopMicTrackOnMute: false,
    },
  };
}

export function ActiveCallOverlay({
  call,
  onLeave,
  onEndForAll,
  onRemoveParticipant,
  onInvite,
  loadInvitees,
  onRefresh,
}: {
  call: CallSession;
  onLeave: (() => void) | undefined;
  onEndForAll: () => void;
  onRemoveParticipant: (userId: string) => void;
  onInvite: (userIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  loadInvitees: (callId: string) => Promise<CallInviteeCandidate[]>;
  onRefresh: () => void;
}) {
  const { viewer } = useCall();
  const [tokenData, setTokenData] = useState<CallTokenResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const leavingRef = useRef(false);
  const mountedRef = useRef(true);
  const options = useMemo(() => roomOptionsFor(), []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const response = await fetch("/api/calls/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ callId: call.id }),
        });
        const payload = (await response.json().catch(() => ({}))) as
          | CallTokenResponse
          | { error?: string };
        if (!response.ok || !("token" in payload)) {
          throw new Error(
            !response.ok && "error" in payload && payload.error
              ? payload.error
              : "Could not join this call.",
          );
        }
        if (live) setTokenData(payload);
      } catch (cause) {
        if (live) {
          setError(
            cause instanceof Error && cause.message
              ? cause.message
              : "Could not join this call.",
          );
        }
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [attempt, call.id]);

  const handleLeave = () => {
    leavingRef.current = true;
    onLeave?.();
  };

  const retry = () => {
    setLoading(true);
    setError(null);
    setRoomError(null);
    setMediaError(null);
    setTokenData(null);
    setAttempt((value) => value + 1);
  };

  const fatal = error ?? roomError;

  return (
    <>
      {minimized ? (
        <MinimizedCallPill
          call={call}
          onRestore={() => setMinimized(false)}
          onLeave={handleLeave}
        />
      ) : null}
      <div
        className={
          minimized
            ? "hidden"
            : "fixed inset-0 z-[115] flex items-stretch justify-center bg-black/70 md:pointer-events-none md:inset-auto md:bottom-5 md:right-5 md:block md:bg-transparent md:p-0"
        }
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-label={`${call.callType === "video" ? "Video" : "Voice"} call`}
          className="pointer-events-auto flex h-dvh w-full flex-col overflow-hidden bg-[#080808] text-white shadow-[0_30px_120px_rgba(0,0,0,0.7)] md:h-[min(74dvh,640px)] md:w-[min(78vw,980px)] md:rounded-[24px] md:border md:border-white/12"
        >
          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                <Loader2 size={24} className="animate-spin" aria-hidden />
              </span>
              <h2 className="text-[18px] font-bold">
                Joining {call.scope === "group" ? call.conversationTitle : call.peerName ?? call.conversationTitle}
              </h2>
              <p className="max-w-[280px] text-[13px] text-zinc-400">
                Securing your short-lived room token and connecting audio first…
              </p>
            </div>
          ) : fatal ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-red-400/20 bg-red-500/10 text-red-300">
                <PhoneOff size={24} aria-hidden />
              </span>
              <h2 className="text-[18px] font-bold">Call could not connect</h2>
              <p className="max-w-[320px] text-[13px] leading-relaxed text-zinc-400">
                {fatal}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={handleLeave}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-white/12 bg-white/[0.05] px-5 text-[13px] font-bold text-zinc-200 hover:bg-white/10"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-white px-5 text-[13px] font-bold text-zinc-950 hover:bg-zinc-200"
                >
                  <RefreshCw size={15} aria-hidden />
                  Try again
                </button>
              </div>
            </div>
          ) : tokenData ? (
            <LiveKitRoom
              serverUrl={tokenData.serverUrl}
              token={tokenData.token}
              connect
              audio={false}
              video={false}
              screen={false}
              options={options}
              connectOptions={{ autoSubscribe: false }}
              onConnected={() => {
                setRoomError(null);
                onRefresh();
              }}
              onDisconnected={() => {
                if (mountedRef.current && !leavingRef.current) {
                  // The server ended the call or the room closed remotely.
                  onRefresh();
                }
              }}
              onError={(cause) => {
                setRoomError(
                  cause?.message
                    ? `Could not connect to the call: ${cause.message}`
                    : "Could not connect to the call. Check your connection and try again.",
                );
              }}
              onMediaDeviceFailure={(failure, kind) => {
                if (kind === "audioinput") {
                  setMediaError(
                    "Microphone access was denied. Allow microphone permission in your browser, then try again.",
                  );
                } else if (kind === "videoinput") {
                  setMediaError(
                    "Camera access was denied or is unavailable. You can stay on audio and retry video.",
                  );
                } else if (failure) {
                  setMediaError("Could not access your media devices.");
                }
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <RoomAudioRenderer />
              <CallRoomStage
                call={call}
                viewer={viewer}
                mediaError={mediaError}
                setMediaError={setMediaError}
                onMinimize={() => setMinimized(true)}
                onLeave={handleLeave}
                onEndForAll={onEndForAll}
                onRemoveParticipant={onRemoveParticipant}
                onInvite={onInvite}
                loadInvitees={loadInvitees}
                minimized={minimized}
              />
            </LiveKitRoom>
          ) : null}
        </section>
      </div>
    </>
  );
}
