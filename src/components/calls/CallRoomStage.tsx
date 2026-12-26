"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ConnectionQuality,
  ConnectionState,
  ParticipantEvent,
  RoomEvent,
  Track,
  VideoPresets,
  type Participant,
  type RemoteParticipant,
} from "livekit-client";
import {
  useConnectionQualityIndicator,
  useConnectionState,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useSpeakingParticipants,
  useTracks,
  VideoTrack,
  type TrackReference,
} from "@livekit/components-react";
import {
  Check,
  ChevronDown,
  Expand,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Shield,
  Signal,
  SignalHigh,
  SignalLow,
  SignalZero,
  UserPlus,
  UserX,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  callDurationLabel,
  type CallInviteeCandidate,
  type CallSession,
} from "@/lib/calls";
import { OctAvatar } from "@/components/messages/messages-ui";
import { useCall } from "./CallProvider";
import { useIsMobile } from "./use-is-mobile";

type QualityPresetKey = "360p" | "540p" | "720p" | "1080p";

function videoPresetKey(): QualityPresetKey {
  const raw = (process.env.NEXT_PUBLIC_CALL_VIDEO_QUALITY || "720p").toLowerCase();
  if (raw === "360p" || raw === "540p" || raw === "1080p") return raw;
  return "720p";
}

function presetFor(key: QualityPresetKey) {
  switch (key) {
    case "360p":
      return VideoPresets.h360;
    case "540p":
      return VideoPresets.h540;
    case "1080p":
      return VideoPresets.h1080;
    default:
      return VideoPresets.h720;
  }
}

function qualityLabel(quality: ConnectionQuality): string {
  switch (quality) {
    case ConnectionQuality.Excellent:
      return "Excellent";
    case ConnectionQuality.Good:
      return "Good";
    case ConnectionQuality.Poor:
      return "Poor";
    case ConnectionQuality.Lost:
      return "Lost";
    default:
      return "Checking";
  }
}

function qualityColor(quality: ConnectionQuality): string {
  if (quality === ConnectionQuality.Excellent) return "text-emerald-400";
  if (quality === ConnectionQuality.Good) return "text-lime-300";
  if (quality === ConnectionQuality.Poor) return "text-amber-300";
  if (quality === ConnectionQuality.Lost) return "text-red-400";
  return "text-zinc-500";
}

function QualityIcon({ quality }: { quality: ConnectionQuality }) {
  if (quality === ConnectionQuality.Excellent) return <SignalHigh size={14} aria-hidden />;
  if (quality === ConnectionQuality.Good) return <Signal size={14} aria-hidden />;
  if (quality === ConnectionQuality.Poor) return <SignalLow size={14} aria-hidden />;
  if (quality === ConnectionQuality.Lost) return <SignalZero size={14} aria-hidden />;
  return <Signal size={14} aria-hidden />;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mediaErrorCopy(kind: "audio" | "video" | "screen" | "generic", message?: string) {
  if (kind === "audio") {
    return "Microphone access was denied. Allow microphone permission in your browser, then try again.";
  }
  if (kind === "video") {
    return "Camera access was denied or is unavailable. You can stay on audio and retry video.";
  }
  if (kind === "screen") {
    return "Screen sharing was blocked or cancelled. Your browser may require HTTPS and a direct click.";
  }
  return message || "Could not access your media devices.";
}

function callTimerStart(call: CallSession): number {
  return Date.parse(call.acceptedAt ?? call.startedAt) || Date.now();
}

function useLiveDuration(call: CallSession): number {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 250);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, []);
  if (now === null) return Math.max(0, call.durationSeconds);
  return Math.max(0, Math.round((now - callTimerStart(call)) / 1000));
}

function ParticipantAvatar({
  name,
  avatarUrl,
  size = 44,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  if (avatarUrl) {
    return <OctAvatar src={avatarUrl} name={name} size={size} />;
  }
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-zinc-700 to-zinc-950 font-bold text-white"
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.32) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function CallRoomStage({
  call,
  viewer,
  mediaError,
  setMediaError,
  onMinimize,
  onLeave,
  onEndForAll,
  onRemoveParticipant,
  onInvite,
  loadInvitees,
  minimized,
}: {
  call: CallSession;
  viewer: { id: string; name: string; avatarUrl: string | null };
  mediaError: string | null;
  setMediaError: (value: string | null) => void;
  onMinimize: () => void;
  onLeave: () => void;
  onEndForAll: () => void;
  onRemoveParticipant: (userId: string) => void;
  onInvite: (userIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  loadInvitees: (callId: string) => Promise<CallInviteeCandidate[]>;
  minimized: boolean;
}) {
  const room = useRoomContext();
  const isMobile = useIsMobile();
  const participants = useParticipants();
  const speakingParticipants = useSpeakingParticipants();
  const tracks = useTracks(
    [Track.Source.Camera, Track.Source.ScreenShare],
    { onlySubscribed: true, room },
  );
  const connectionState = useConnectionState(room);
  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
  } = useLocalParticipant({ room });
  const { quality } = useConnectionQualityIndicator({ participant: localParticipant });
  const viewerRef = viewer;
  const duration = useLiveDuration(call);

  const [panelOpen, setPanelOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitees, setInvitees] = useState<CallInviteeCandidate[]>([]);
  const [inviteesLoading, setInviteesLoading] = useState(false);
  const [selectedInvitees, setSelectedInvitees] = useState<Set<string>>(() => new Set());
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [controlsError, setControlsError] = useState<string | null>(null);
  const [controlsBusy, setControlsBusy] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [outputOpen, setOutputOpen] = useState(false);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeOutput, setActiveOutput] = useState<string>("default");
  const [pipPos, setPipPos] = useState<{ x: number; y: number } | null>(null);
  const [subVersion, setSubVersion] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mediaInitRef = useRef(false);
  const pipDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const isVideo = call.callType === "video";
  const speakingIds = useMemo(
    () => new Set(speakingParticipants.map((participant) => participant.identity)),
    [speakingParticipants],
  );

  const participantInfo = useMemo(() => {
    const map = new Map(call.participants.map((entry) => [entry.userId, entry]));
    if (!map.has(viewerRef.id)) {
      map.set(viewerRef.id, {
        userId: viewerRef.id,
        name: viewerRef.name,
        username: null,
        handle: "",
        avatarUrl: viewerRef.avatarUrl,
        status: "joined",
        isModerator: call.isModerator,
        isInitiator: call.initiatorId === viewerRef.id,
        invitedAt: call.startedAt,
        respondedAt: call.startedAt,
        joinedAt: call.startedAt,
        leftAt: null,
      });
    }
    return map;
  }, [call, viewerRef]);

  const remoteParticipants = useMemo(
    () =>
      participants
        .filter((participant) => !participant.isLocal)
        .sort((left, right) => {
          const speakingDelta =
            (speakingIds.has(right.identity) ? 1 : 0) -
            (speakingIds.has(left.identity) ? 1 : 0);
          if (speakingDelta !== 0) return speakingDelta;
          const leftName = participantInfo.get(left.identity)?.name ?? left.name ?? left.identity;
          const rightName = participantInfo.get(right.identity)?.name ?? right.name ?? right.identity;
          return leftName.localeCompare(rightName);
        }),
    [participantInfo, participants, speakingIds],
  );

  const maxVisibleRemoteVideo = isMobile ? 3 : 8;
  const screenTrack =
    tracks.find((track) => track.source === Track.Source.ScreenShare) ?? null;
  const visibleRemoteParticipants = isVideo
    ? remoteParticipants.slice(0, maxVisibleRemoteVideo)
    : [];
  const visibleIdentityKey = (() => {
    const ids = new Set(visibleRemoteParticipants.map((participant) => participant.identity));
    if (screenTrack?.participant) ids.add(screenTrack.participant.identity);
    return Array.from(ids).sort().join(",");
  })();

  const cameraTrackFor = useCallback(
    (identity: string) =>
      tracks.find(
        (track) =>
          track.participant?.identity === identity &&
          track.source === Track.Source.Camera &&
          track.publication,
      ) ?? null,
    [tracks],
  );
  const localCameraTrack = cameraTrackFor(viewerRef.id);
  const localScreenTrack = tracks.find(
    (track) =>
      track.participant?.identity === viewerRef.id &&
      track.source === Track.Source.ScreenShare,
  );

  // Audio-first publish: connect, enable mic, then camera for video calls.
  useEffect(() => {
    if (connectionState !== ConnectionState.Connected || mediaInitRef.current) return;
    mediaInitRef.current = true;
    let cancelled = false;
    void (async () => {
      try {
        await localParticipant.setMicrophoneEnabled(true);
      } catch {
        if (!cancelled) setMediaError(mediaErrorCopy("audio"));
      }
      if (cancelled || call.callType !== "video") return;
      try {
        const preset = presetFor(videoPresetKey());
        await localParticipant.setCameraEnabled(true, {
          resolution: preset.resolution,
        });
      } catch {
        if (!cancelled) setMediaError(mediaErrorCopy("video"));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [call.callType, connectionState, localParticipant, setMediaError]);

  // Stop local capture tracks when leaving/unmounting.
  useEffect(() => {
    const participant = localParticipant;
    return () => {
      void participant.setMicrophoneEnabled(false).catch(() => {});
      void participant.setCameraEnabled(false).catch(() => {});
      void participant.setScreenShareEnabled(false).catch(() => {});
    };
  }, [localParticipant]);

  // Re-run selective subscriptions on track/participant/speaker changes.
  useEffect(() => {
    const bump = () => setSubVersion((value) => value + 1);
    const events = [
      RoomEvent.TrackPublished,
      RoomEvent.TrackUnpublished,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.ActiveSpeakersChanged,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
    ] as const;
    for (const event of events) room.on(event, bump);
    return () => {
      for (const event of events) room.off(event, bump);
    };
  }, [room]);

  useEffect(() => {
    const visible = new Set(visibleIdentityKey ? visibleIdentityKey.split(",") : []);
    for (const participant of room.remoteParticipants.values()) {
      const remote = participant as RemoteParticipant;
      const showVideo = visible.has(remote.identity);
      for (const publication of remote.trackPublications.values()) {
        if (publication.kind === Track.Kind.Audio) {
          // Audio is always subscribed for active calls.
          if (!publication.isSubscribed) publication.setSubscribed(true);
        } else if (publication.kind === Track.Kind.Video) {
          // Only visible tiles / active speakers / screen share get video.
          publication.setSubscribed(showVideo);
        }
      }
    }
  }, [room, subVersion, visibleIdentityKey]);

  // Media output / camera device lists.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
    let cancelled = false;
    const refresh = () => {
      void navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (cancelled) return;
          setOutputs(devices.filter((device) => device.kind === "audiooutput"));
          setCameras(devices.filter((device) => device.kind === "videoinput"));
        })
        .catch(() => {});
    };
    refresh();
    navigator.mediaDevices.addEventListener("devicechange", refresh);
    return () => {
      cancelled = true;
      navigator.mediaDevices.removeEventListener("devicechange", refresh);
    };
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Reflect LiveKit permission errors from local participant events.
  useEffect(() => {
    const onDeviceError = (error: Error, kind?: MediaDeviceKind) => {
      setMediaError(mediaErrorCopy(kind === "audioinput" ? "audio" : "video", error.message));
    };
    localParticipant.on(ParticipantEvent.MediaDevicesError, onDeviceError);
    return () => {
      localParticipant.off(ParticipantEvent.MediaDevicesError, onDeviceError);
    };
  }, [localParticipant, setMediaError]);

  const toggleMic = async () => {
    if (controlsBusy) return;
    setControlsBusy("mic");
    setControlsError(null);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
      if (!isMicrophoneEnabled) setMediaError(null);
    } catch {
      setMediaError(mediaErrorCopy("audio"));
    } finally {
      setControlsBusy(null);
    }
  };

  const toggleCamera = async () => {
    if (controlsBusy) return;
    setControlsBusy("camera");
    setControlsError(null);
    try {
      const preset = presetFor(videoPresetKey());
      await localParticipant.setCameraEnabled(!isCameraEnabled, {
        resolution: preset.resolution,
      });
      if (!isCameraEnabled) setMediaError(null);
    } catch {
      setMediaError(mediaErrorCopy("video"));
    } finally {
      setControlsBusy(null);
    }
  };

  const toggleScreenShare = async () => {
    if (controlsBusy) return;
    setControlsBusy("screen");
    setControlsError(null);
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch {
      setMediaError(mediaErrorCopy("screen"));
    } finally {
      setControlsBusy(null);
    }
  };

  const cycleCamera = async () => {
    if (controlsBusy || cameras.length < 2) return;
    setControlsBusy("camera-switch");
    try {
      const currentId =
        localParticipant.getTrackPublication(Track.Source.Camera)?.track?.mediaStreamTrack.getSettings()
          .deviceId ?? "";
      const index = cameras.findIndex((device) => device.deviceId === currentId);
      const next = cameras[(index + 1 + cameras.length) % cameras.length];
      if (next) await room.switchActiveDevice("videoinput", next.deviceId);
    } catch {
      setControlsError("Could not switch cameras on this device.");
    } finally {
      setControlsBusy(null);
    }
  };

  const chooseOutput = async (deviceId: string) => {
    setOutputOpen(false);
    try {
      const switched = await room.switchActiveDevice("audiooutput", deviceId);
      if (switched) setActiveOutput(deviceId);
    } catch {
      setControlsError("Audio output selection is not supported in this browser.");
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      setControlsError("Fullscreen is not available in this browser.");
    }
  };

  const openInvite = async () => {
    setPanelOpen(true);
    setInviteOpen(true);
    setInviteError(null);
    setInviteesLoading(true);
    try {
      const list = await loadInvitees(call.id);
      setInvitees(list);
      setSelectedInvitees(
        new Set(
          list
            .filter((entry) => entry.status === "declined" || entry.status === "missed" || entry.status === "left")
            .map((entry) => entry.id),
        ),
      );
    } finally {
      setInviteesLoading(false);
    }
  };

  const submitInvites = async () => {
    if (inviteBusy || selectedInvitees.size === 0) return;
    setInviteBusy(true);
    setInviteError(null);
    const result = await onInvite(Array.from(selectedInvitees));
    setInviteBusy(false);
    if (!result.ok) {
      setInviteError(result.error ?? "Could not invite those people.");
      return;
    }
    const refreshed = await loadInvitees(call.id);
    setInvitees(refreshed);
    setSelectedInvitees(new Set());
  };

  const startPipDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const pip = event.currentTarget.getBoundingClientRect();
    const origX = pipPos?.x ?? Math.max(8, rect.width - pip.width - 12);
    const origY = pipPos?.y ?? Math.max(8, rect.height - pip.height - 108);
    pipDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origX,
      origY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const movePipDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = pipDragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage || drag.pointerId !== event.pointerId) return;
    const rect = stage.getBoundingClientRect();
    const pip = event.currentTarget.getBoundingClientRect();
    const nextX = Math.max(8, Math.min(rect.width - pip.width - 8, drag.origX + event.clientX - drag.startX));
    const nextY = Math.max(8, Math.min(rect.height - pip.height - 8, drag.origY + event.clientY - drag.startY));
    setPipPos({ x: nextX, y: nextY });
  };

  const endPipDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pipDragRef.current?.pointerId === event.pointerId) {
      pipDragRef.current = null;
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const activeSpeaker =
    remoteParticipants.find((participant) => speakingIds.has(participant.identity)) ??
    remoteParticipants[0] ??
    localParticipant;
  const activeSpeakerInfo = participantInfo.get(activeSpeaker.identity);

  const ringingInvitees = call.participants.filter((entry) => entry.status === "invited");
  const joinedCallParticipants = call.participants.filter((entry) => entry.status === "joined");

  const controlButton =
    "relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.06] text-white transition hover:bg-white/[0.12] active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

  const remoteGridCols =
    visibleRemoteParticipants.length <= 1
      ? "grid-cols-1"
      : visibleRemoteParticipants.length <= 4
        ? "grid-cols-2"
        : "grid-cols-3";

  const renderVideoTile = (participant: Participant, compact = false) => {
    const info = participantInfo.get(participant.identity);
    const name = info?.name ?? participant.name ?? (participant.isLocal ? viewerRef.name : "Member");
    const avatarUrl = info?.avatarUrl ?? null;
    const speaking = speakingIds.has(participant.identity);
    const camera = cameraTrackFor(participant.identity);
    const micOn = participant.isMicrophoneEnabled;
    return (
      <div
        key={participant.identity}
        className={cn(
          "relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-2xl border bg-[#141416]",
          compact ? "aspect-video" : "h-full w-full",
          speaking ? "border-emerald-400/80 shadow-[0_0_0_2px_rgba(52,211,153,0.25)]" : "border-white/10",
        )}
      >
        {camera?.publication && camera.publication.isSubscribed ? (
          <VideoTrack
            trackRef={camera as TrackReference}
            className="h-full w-full object-cover"
            playsInline
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
            <ParticipantAvatar name={name} avatarUrl={avatarUrl} size={compact ? 46 : 78} />
            {!compact ? (
              <p className="max-w-full truncate text-sm font-semibold text-zinc-200">{name}</p>
            ) : null}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2 pt-6">
          {speaking ? (
            <span className="flex items-end gap-0.5" aria-label="Speaking" title="Speaking">
              <span className="h-2 w-0.5 animate-pulse rounded-full bg-emerald-300" />
              <span className="h-3 w-0.5 animate-pulse rounded-full bg-emerald-300 [animation-delay:120ms]" />
              <span className="h-2 w-0.5 animate-pulse rounded-full bg-emerald-300 [animation-delay:240ms]" />
            </span>
          ) : null}
          <span className="min-w-0 truncate text-[12px] font-semibold text-white">
            {participant.isLocal ? "You" : name}
          </span>
          {info?.isModerator ? (
            <Shield size={12} className="shrink-0 text-zinc-300" aria-label="Moderator" />
          ) : null}
          <span className="ml-auto shrink-0 text-zinc-300">
            {micOn ? <Mic size={13} aria-hidden /> : <MicOff size={13} className="text-red-300" aria-hidden />}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="flex h-full w-full min-h-0 bg-[#080808] text-white"
      aria-hidden={minimized || undefined}
    >
      <div ref={stageRef} className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <div className="relative z-20 flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-black/50 px-4 py-2.5 backdrop-blur-xl">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-[15px] font-bold leading-tight">
                {call.scope === "group" ? call.conversationTitle : call.peerName ?? call.conversationTitle}
              </h2>
              <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                {isVideo ? "Video" : "Voice"}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-2 text-[11.5px] text-zinc-400">
              <span className="tabular-nums text-zinc-200">{callDurationLabel(duration)}</span>
              <span className="inline-flex items-center gap-1">
                <span className={qualityColor(quality)}>
                  <QualityIcon quality={quality} />
                </span>
                <span className={qualityColor(quality)}>{qualityLabel(quality)}</span>
              </span>
              {call.scope === "group" ? (
                <span className="truncate">
                  · {Math.max(participants.length, joinedCallParticipants.length)} in call
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {call.scope === "group" ? (
              <button
                type="button"
                onClick={() => void openInvite()}
                aria-label="Invite participants"
                title="Invite participants"
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <UserPlus size={17} aria-hidden />
              </button>
            ) : null}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {fullscreen ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}
            </button>
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Minimize call"
              title="Minimize call"
              className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <ChevronDown size={18} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setPanelOpen((open) => !open)}
              aria-label={panelOpen ? "Hide participants" : "Show participants"}
              aria-pressed={panelOpen}
              title="Participants"
              className={cn(
                "relative flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                panelOpen && "bg-white/10 text-white",
              )}
            >
              <Users size={17} aria-hidden />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold text-black">
                {Math.max(1, joinedCallParticipants.length)}
              </span>
            </button>
          </div>
        </div>

        {connectionState === ConnectionState.Reconnecting ? (
          <div className="flex items-center justify-center gap-2 border-b border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-[11.5px] font-medium text-amber-200">
            <Loader2 size={13} className="animate-spin" aria-hidden />
            Reconnecting…
          </div>
        ) : null}
        {mediaError ? (
          <div className="flex items-start gap-2 border-b border-amber-400/20 bg-amber-500/10 px-3 py-2 text-[11.5px] text-amber-100">
            <span className="flex-1">{mediaError}</span>
            {isVideo && !isCameraEnabled ? (
              <button
                type="button"
                onClick={() => void toggleCamera()}
                className="shrink-0 rounded-full border border-amber-200/30 px-2.5 py-1 font-semibold text-amber-100 hover:bg-amber-200/10"
              >
                Retry camera
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setMediaError(null)}
              aria-label="Dismiss media message"
              className="shrink-0 rounded-full p-1 hover:bg-white/10"
            >
              <X size={12} aria-hidden />
            </button>
          </div>
        ) : null}
        {controlsError ? (
          <div className="border-b border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[11.5px] text-zinc-300">
            {controlsError}
          </div>
        ) : null}

        {/* Stage area */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {isVideo ? (
            <div className="relative flex min-h-0 flex-1 flex-col gap-2 p-3">
              {screenTrack ? (
                <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10 bg-black">
                  <VideoTrack
                    trackRef={screenTrack as TrackReference}
                    className="h-full w-full object-contain"
                    playsInline
                  />
                  <div className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                    {participantInfo.get(screenTrack.participant?.identity ?? "")?.name ?? "Screen"} is presenting
                  </div>
                </div>
              ) : null}
              <div
                className={cn(
                  "grid min-h-0 flex-1 gap-2",
                  screenTrack
                    ? "max-h-[150px] shrink-0 grid-cols-4"
                    : visibleRemoteParticipants.length <= 1
                      ? "grid-cols-1"
                      : remoteGridCols,
                  !screenTrack && visibleRemoteParticipants.length === 0 && "flex items-center justify-center",
                )}
              >
                {visibleRemoteParticipants.length === 0 && !screenTrack ? (
                  <div className="flex flex-col items-center justify-center text-center">
                    <ParticipantAvatar
                      name={activeSpeakerInfo?.name ?? "Waiting"}
                      avatarUrl={activeSpeakerInfo?.avatarUrl ?? null}
                      size={92}
                    />
                    <p className="mt-3 text-[15px] font-semibold text-zinc-200">
                      {activeSpeakerInfo?.name ?? "Waiting for video"}
                    </p>
                    <p className="mt-1 text-[12px] text-zinc-500">
                      {remoteParticipants.length === 0
                        ? "Waiting for others to join…"
                        : "Camera is off"}
                    </p>
                  </div>
                ) : null}
                {visibleRemoteParticipants.map((participant) =>
                  renderVideoTile(participant, Boolean(screenTrack)),
                )}
              </div>

              {/* Draggable local PiP */}
              <div
                onPointerDown={startPipDrag}
                onPointerMove={movePipDrag}
                onPointerUp={endPipDrag}
                onPointerCancel={endPipDrag}
                style={
                  isMobile && pipPos
                    ? { left: pipPos.x, top: pipPos.y }
                    : pipPos
                      ? { left: pipPos.x, top: pipPos.y }
                      : undefined
                }
                className={cn(
                  "absolute z-30 h-[112px] w-[82px] touch-none select-none overflow-hidden rounded-2xl border border-white/20 bg-[#141416] shadow-2xl sm:h-[140px] sm:w-[104px]",
                  !pipPos && "bottom-3 right-3 sm:bottom-4 sm:right-4",
                )}
              >
                {localCameraTrack?.publication?.isSubscribed && isCameraEnabled ? (
                  <VideoTrack
                    trackRef={localCameraTrack as TrackReference}
                    className="h-full w-full object-cover"
                    playsInline
                    muted
                  />
                ) : localScreenTrack?.publication?.isSubscribed ? (
                  <VideoTrack
                    trackRef={localScreenTrack as TrackReference}
                    className="h-full w-full object-cover"
                    playsInline
                    muted
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#18181b] text-center">
                    <ParticipantAvatar name={viewerRef.name} avatarUrl={viewerRef.avatarUrl} size={38} />
                    <span className="text-[9px] font-medium text-zinc-400">Camera off</span>
                  </div>
                )}
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/85 to-transparent px-1.5 pb-1.5 pt-4 text-[9.5px] font-semibold text-white">
                  <span className="truncate">You</span>
                  <span className="ml-auto">
                    {isMicrophoneEnabled ? (
                      <Mic size={10} aria-hidden />
                    ) : (
                      <MicOff size={10} className="text-red-300" aria-hidden />
                    )}
                  </span>
                </span>
              </div>
            </div>
          ) : (
            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-5 py-8 text-center">
              <div className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.08),transparent_55%)]" />
              {call.scope === "group" ? (
                <div className="relative z-10 flex max-w-[520px] flex-wrap items-center justify-center gap-4">
                  {participants.map((participant) => {
                    const identity = participant.identity;
                    const info = participantInfo.get(identity);
                    const name = info?.name ?? participant.name ?? (participant.isLocal ? viewerRef.name : "Member");
                    const speaking = speakingIds.has(identity);
                    const micOn = participant.isMicrophoneEnabled;
                    return (
                      <div key={identity} className="flex w-[88px] flex-col items-center gap-1.5">
                        <div
                          className={cn(
                            "relative flex h-20 w-20 items-center justify-center rounded-full border-2 p-1 transition",
                            speaking
                              ? "border-emerald-400 shadow-[0_0_0_4px_rgba(52,211,153,0.18)]"
                              : "border-white/10",
                          )}
                        >
                          <ParticipantAvatar name={name} avatarUrl={info?.avatarUrl ?? null} size={66} />
                          <span
                            className={cn(
                              "absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-black bg-zinc-900",
                              micOn ? "text-zinc-200" : "text-red-300",
                            )}
                          >
                            {micOn ? <Mic size={12} aria-hidden /> : <MicOff size={12} aria-hidden />}
                          </span>
                        </div>
                        <span className="max-w-full truncate text-[11.5px] font-semibold text-zinc-200">
                          {participant.isLocal ? "You" : name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="relative z-10 flex flex-col items-center">
                  <div
                    className={cn(
                      "relative flex h-32 w-32 items-center justify-center rounded-full border-2 p-1.5",
                      speakingIds.has(activeSpeaker.identity)
                        ? "border-emerald-400 shadow-[0_0_0_8px_rgba(52,211,153,0.14)]"
                        : "border-white/10",
                    )}
                  >
                    <ParticipantAvatar
                      name={activeSpeakerInfo?.name ?? call.peerName ?? "Member"}
                      avatarUrl={activeSpeakerInfo?.avatarUrl ?? null}
                      size={108}
                    />
                  </div>
                  <h3 className="mt-5 text-[22px] font-bold tracking-tight text-white">
                    {activeSpeakerInfo?.name ?? call.peerName ?? call.conversationTitle}
                  </h3>
                  <p className="mt-1 text-[13px] text-zinc-400">
                    {speakingIds.has(activeSpeaker.identity) ? "Speaking" : "Connected"} ·{" "}
                    {callDurationLabel(duration)}
                  </p>
                </div>
              )}
            </div>
          )}

          {minimized ? null : null}
        </div>

        {/* Controls */}
        <div className="relative z-20 flex shrink-0 items-center justify-center gap-2 border-t border-white/[0.08] bg-black/70 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:gap-3">
          <button
            type="button"
            onClick={() => void toggleMic()}
            disabled={controlsBusy === "mic"}
            aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            title={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            aria-pressed={!isMicrophoneEnabled}
            className={cn(controlButton, !isMicrophoneEnabled && "border-red-400/30 bg-red-500/15 text-red-200")}
          >
            {isMicrophoneEnabled ? <Mic size={19} aria-hidden /> : <MicOff size={19} aria-hidden />}
          </button>
          {isVideo ? (
            <button
              type="button"
              onClick={() => void toggleCamera()}
              disabled={controlsBusy === "camera"}
              aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
              title={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
              aria-pressed={!isCameraEnabled}
              className={cn(controlButton, !isCameraEnabled && "border-red-400/30 bg-red-500/15 text-red-200")}
            >
              {isCameraEnabled ? <Video size={19} aria-hidden /> : <VideoOff size={19} aria-hidden />}
            </button>
          ) : null}
          {isVideo ? (
            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              disabled={controlsBusy === "screen"}
              aria-label={isScreenShareEnabled ? "Stop screen sharing" : "Share screen"}
              title={isScreenShareEnabled ? "Stop screen sharing" : "Share screen"}
              aria-pressed={isScreenShareEnabled}
              className={cn(controlButton, isScreenShareEnabled && "border-emerald-400/40 bg-emerald-500/20 text-emerald-200")}
            >
              {isScreenShareEnabled ? <MonitorX size={19} aria-hidden /> : <MonitorUp size={19} aria-hidden />}
            </button>
          ) : null}
          {isMobile && isVideo && cameras.length > 1 ? (
            <button
              type="button"
              onClick={() => void cycleCamera()}
              disabled={controlsBusy === "camera-switch"}
              aria-label="Switch camera"
              title="Switch camera"
              className={controlButton}
            >
              <Expand size={18} aria-hidden />
            </button>
          ) : null}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOutputOpen((open) => !open)}
              aria-label="Audio output"
              title="Audio output"
              aria-expanded={outputOpen}
              className={controlButton}
            >
              <Volume2 size={19} aria-hidden />
            </button>
            {outputOpen ? (
              <div className="absolute bottom-[calc(100%+10px)] left-1/2 z-40 w-56 -translate-x-1/2 rounded-2xl border border-white/12 bg-[#151517] p-1.5 shadow-2xl">
                <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Speaker
                </p>
                {outputs.length <= 1 ? (
                  <p className="px-2.5 py-2 text-[12px] text-zinc-400">
                    {outputs.length === 0
                      ? "This browser uses the system audio output."
                      : "Default audio output"}
                  </p>
                ) : (
                  outputs.map((device, index) => (
                    <button
                      key={device.deviceId || `out-${index}`}
                      type="button"
                      onClick={() => void chooseOutput(device.deviceId || "default")}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium text-zinc-200 hover:bg-white/[0.07]"
                    >
                      <Volume2 size={14} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">
                        {device.label || `Speaker ${index + 1}`}
                      </span>
                      {activeOutput === device.deviceId ? <Check size={14} aria-hidden /> : null}
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onLeave}
            aria-label={call.scope === "group" ? "Leave call" : "End call"}
            title={call.scope === "group" ? "Leave call" : "End call"}
            className="inline-flex h-12 min-w-[56px] shrink-0 items-center justify-center gap-2 rounded-full bg-red-500 px-4 text-[14px] font-bold text-white transition hover:bg-red-400 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/60 sm:px-5"
          >
            <PhoneOff size={19} aria-hidden />
            <span className="hidden sm:inline">{call.scope === "group" ? "Leave" : "End"}</span>
          </button>
        </div>
      </div>

      {/* Participant panel */}
      {panelOpen ? (
        <aside
          aria-label="Call participants"
          className={cn(
            "absolute inset-y-0 right-0 z-40 flex w-[min(320px,90vw)] flex-col border-l border-white/[0.08] bg-[#111113] shadow-2xl md:static md:z-auto md:w-[300px] md:shadow-none",
          )}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <div>
              <h3 className="text-[14px] font-bold">Participants</h3>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {participants.length} connected · {ringingInvitees.length} ringing
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close participants"
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white md:hidden"
            >
              <X size={16} aria-hidden />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
            {inviteOpen && call.scope === "group" ? (
              <div className="mb-3 rounded-2xl border border-white/[0.08] bg-black/30 p-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-bold text-zinc-200">Invite group members</p>
                  <button
                    type="button"
                    onClick={() => setInviteOpen(false)}
                    className="text-[11px] font-semibold text-zinc-400 hover:text-white"
                  >
                    Done
                  </button>
                </div>
                {inviteesLoading ? (
                  <div className="flex items-center gap-2 px-1 py-3 text-[12px] text-zinc-400">
                    <Loader2 size={14} className="animate-spin" aria-hidden /> Loading members…
                  </div>
                ) : (
                  <>
                    <ul className="mt-2 max-h-[220px] space-y-0.5 overflow-y-auto">
                      {invitees
                        .filter((entry) => entry.id !== viewerRef.id)
                        .map((entry) => {
                          const unavailable = entry.status === "joined" || entry.status === "invited" || entry.status === "removed";
                          const selected = selectedInvitees.has(entry.id);
                          return (
                            <li key={entry.id}>
                              <button
                                type="button"
                                disabled={unavailable || inviteBusy}
                                onClick={() =>
                                  setSelectedInvitees((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(entry.id)) next.delete(entry.id);
                                    else next.add(entry.id);
                                    return next;
                                  })
                                }
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition",
                                  unavailable
                                    ? "opacity-45"
                                    : selected
                                      ? "bg-white/[0.1]"
                                      : "hover:bg-white/[0.05]",
                                )}
                              >
                                <ParticipantAvatar name={entry.name} avatarUrl={entry.avatarUrl} size={34} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[12.5px] font-semibold text-zinc-100">
                                    {entry.name}
                                  </span>
                                  <span className="block truncate text-[10.5px] text-zinc-500">
                                    {entry.handle}
                                    {entry.role === "leader"
                                      ? " · Founder"
                                      : entry.role === "admin"
                                        ? " · Admin"
                                        : ""}
                                  </span>
                                </span>
                                {unavailable ? (
                                  <span className="shrink-0 text-[10px] font-semibold text-zinc-500">
                                    {entry.status === "joined" ? "In call" : "Invited"}
                                  </span>
                                ) : (
                                  <span
                                    className={cn(
                                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                                      selected
                                        ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                                        : "border-white/20",
                                    )}
                                  >
                                    {selected ? <Check size={13} strokeWidth={3} aria-hidden /> : null}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                    </ul>
                    {inviteError ? (
                      <p className="mt-2 px-1 text-[11px] text-red-300">{inviteError}</p>
                    ) : null}
                    <button
                      type="button"
                      disabled={inviteBusy || selectedInvitees.size === 0}
                      onClick={() => void submitInvites()}
                      className="mt-2.5 inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-full bg-white text-[12.5px] font-bold text-zinc-950 disabled:opacity-40"
                    >
                      {inviteBusy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <UserPlus size={14} aria-hidden />}
                      Invite {selectedInvitees.size > 0 ? `(${selectedInvitees.size})` : ""}
                    </button>
                  </>
                )}
              </div>
            ) : null}

            <ul className="space-y-0.5">
              {participants.map((participant) => {
                const identity = participant.identity;
                const info = participantInfo.get(identity);
                const isLocal = participant.isLocal;
                const name = info?.name ?? participant.name ?? (isLocal ? viewerRef.name : "Member");
                const speaking = speakingIds.has(identity);
                const canModerate = call.isModerator && !isLocal && call.scope === "group";
                return (
                  <li
                    key={identity}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-white/[0.04]"
                  >
                    <div className="relative shrink-0">
                      <ParticipantAvatar name={name} avatarUrl={info?.avatarUrl ?? null} size={34} />
                      {speaking ? (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#111113] bg-emerald-400" />
                      ) : null}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-zinc-100">
                        <span className="truncate">{isLocal ? `${name} (you)` : name}</span>
                        {info?.isModerator ? (
                          <Shield size={12} className="shrink-0 text-zinc-400" aria-label="Moderator" />
                        ) : null}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-zinc-500">
                        {participant.isMicrophoneEnabled ? (
                          <Mic size={11} aria-hidden />
                        ) : (
                          <MicOff size={11} className="text-red-300" aria-hidden />
                        )}
                        {speaking ? "Speaking" : participant.isMicrophoneEnabled ? "Mic on" : "Muted"}
                        {isVideo ? (
                          <>
                            <span aria-hidden>·</span>
                            {participant.isCameraEnabled ? "Camera on" : "Camera off"}
                          </>
                        ) : null}
                      </span>
                    </span>
                    {canModerate ? (
                      <button
                        type="button"
                        onClick={() => onRemoveParticipant(identity)}
                        aria-label={`Remove ${name} from call`}
                        title="Remove from call"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-red-500/15 hover:text-red-300"
                      >
                        <UserX size={15} aria-hidden />
                      </button>
                    ) : null}
                  </li>
                );
              })}
              {ringingInvitees.map((entry) => (
                <li key={`invited-${entry.userId}`} className="flex items-center gap-2.5 rounded-xl px-2 py-2 opacity-70">
                  <ParticipantAvatar name={entry.name} avatarUrl={entry.avatarUrl} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-zinc-200">{entry.name}</span>
                    <span className="mt-0.5 block text-[10.5px] text-zinc-500">Ringing / invited</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {call.scope === "group" && call.isModerator ? (
            <div className="shrink-0 border-t border-white/[0.08] p-3">
              <button
                type="button"
                onClick={onEndForAll}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 text-[12.5px] font-bold text-red-200 transition hover:bg-red-500/20"
              >
                <PhoneOff size={15} aria-hidden />
                End call for everyone
              </button>
            </div>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}

export function MinimizedCallPill({
  call,
  onRestore,
  onLeave,
}: {
  call: CallSession;
  onRestore: () => void;
  onLeave: () => void;
}) {
  const duration = useLiveDuration(call);
  const title = call.scope === "group" ? call.conversationTitle : call.peerName ?? call.conversationTitle;
  return (
    <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-3 z-[125] flex items-center gap-2 rounded-full border border-white/15 bg-[#111113]/95 py-2 pl-3 pr-2 text-white shadow-2xl backdrop-blur-xl md:bottom-5 md:right-5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
        <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/40" />
        {call.callType === "video" ? <Video size={15} aria-hidden /> : <Mic size={15} aria-hidden />}
      </span>
      <button
        type="button"
        onClick={onRestore}
        className="min-w-0 max-w-[150px] text-left sm:max-w-[200px]"
      >
        <span className="block truncate text-[12.5px] font-bold">{title}</span>
        <span className="block text-[10.5px] tabular-nums text-zinc-400">
          {callDurationLabel(duration)} · Return to call
        </span>
      </button>
      <button
        type="button"
        onClick={onLeave}
        aria-label={call.scope === "group" ? "Leave call" : "End call"}
        title={call.scope === "group" ? "Leave call" : "End call"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500 text-white transition hover:bg-red-400"
      >
        <PhoneOff size={15} aria-hidden />
      </button>
    </div>
  );
}
