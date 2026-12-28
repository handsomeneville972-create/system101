"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  VideoTrack,
  useLocalParticipant,
  useTracks,
  type TrackReference,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  LogOut,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  ScreenShareOff,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import {
  starterDraftsFor,
  type ChatRoom,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import {
  joinRoomVoiceAction,
  leaveRoomVoiceAction,
  updateRoomVoicePresenceAction,
} from "@/lib/actions/chat-rooms";
import { MiniAvatar, RoomsOct } from "./RoomsOct";

type VoiceToken = { token: string; serverUrl: string; roomName: string };

export function RoomVoiceStage({
  room,
  bundle,
  onToast,
  onInsertDraft,
}: {
  room: ChatRoom;
  bundle: RoomsBundle;
  onToast?: (message: string) => void;
  onInsertDraft?: (draft: string) => void;
}) {
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tokenData, setTokenData] = useState<VoiceToken | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const joinedRef = useRef(joined);
  useEffect(() => {
    joinedRef.current = joined;
  }, [joined]);
  const roomId = room.id;

  const stopLocalMedia = useCallback(() => {
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
    videoStreamRef.current?.getTracks().forEach((track) => track.stop());
    videoStreamRef.current = null;
    if (previewRef.current) previewRef.current.srcObject = null;
  }, []);

  const leaveVoice = useCallback(
    async (message?: string) => {
      stopLocalMedia();
      setJoined(false);
      setTokenData(null);
      setMicOn(true);
      setCameraOn(false);
      setScreenOn(false);
      setJoining(false);
      if (message) onToast?.(message);
      try {
        await leaveRoomVoiceAction(roomId);
      } catch {
        // Presence cleanup is best-effort; the panel realtime refresh reconciles.
      }
    },
    [onToast, roomId, stopLocalMedia],
  );

  useEffect(() => {
    return () => {
      if (joinedRef.current) {
        void leaveRoomVoiceAction(roomId).catch(() => {});
      }
      stopLocalMedia();
    };
  }, [roomId, stopLocalMedia]);

  /* Paused live: everyone inside voice is disconnected; text stays readable. */
  useEffect(() => {
    if (joined && room.status === "paused") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void leaveVoice("Voice room was paused. You left voice.");
    }
  }, [joined, room.status, leaveVoice]);

  /* Attach fallback local preview stream. */
  useEffect(() => {
    const video = previewRef.current;
    if (!video) return;
    if (videoStreamRef.current && (cameraOn || screenOn) && !tokenData) {
      video.srcObject = videoStreamRef.current;
      void video.play().catch(() => {});
    } else if (!cameraOn && !screenOn) {
      video.srcObject = null;
    }
  }, [cameraOn, screenOn, tokenData, joined]);

  const reportPresence = useCallback(
    (next: { micOn?: boolean; cameraOn?: boolean; screenSharing?: boolean }) => {
      void updateRoomVoicePresenceAction({ roomId, ...next }).catch(() => {});
    },
    [roomId],
  );

  const joinVoice = async () => {
    if (joining || joined) return;
    setJoining(true);
    setError(null);
    setNote(null);
    let stream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("unsupported");
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (cause) {
      setJoining(false);
      const denied =
        cause instanceof DOMException &&
        (cause.name === "NotAllowedError" || cause.name === "SecurityError");
      setError(
        denied
          ? "Microphone access was denied. Allow microphone permission in your browser, then try Join voice again."
          : "No microphone was found. Connect a microphone or allow audio access, then try Join voice again.",
      );
      return;
    }
    audioStreamRef.current = stream;
    const joinResult = await joinRoomVoiceAction(roomId);
    if (!joinResult.ok) {
      stopLocalMedia();
      setJoining(false);
      setError(joinResult.error);
      return;
    }
    setJoined(true);
    setMicOn(true);
    setCameraOn(false);
    setScreenOn(false);

    try {
      const response = await fetch("/api/chat-rooms/token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      const payload = (await response.json().catch(() => ({}))) as Partial<VoiceToken> & { error?: string };
      if (response.ok && payload.token && payload.serverUrl && payload.roomName) {
        // LiveKit publishes its own tracks; release the permission-check stream.
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        setTokenData({
          token: payload.token,
          serverUrl: payload.serverUrl,
          roomName: payload.roomName,
        });
      } else if (response.status === 503) {
        setNote("Live audio relay is not configured; presence and local media controls are active.");
      } else if (response.status === 409) {
        stopLocalMedia();
        setJoined(false);
        await leaveRoomVoiceAction(roomId).catch(() => {});
        setError(payload.error || "This voice room is paused.");
      } else {
        setNote("Live audio relay is unavailable right now; presence and local media controls are active.");
      }
    } catch {
      setNote("Live audio relay is unavailable right now; presence and local media controls are active.");
    } finally {
      setJoining(false);
      onToast?.(`Joined ${room.emoji} ${room.name}`);
    }
  };

  const toggleFallbackMic = () => {
    const next = !micOn;
    audioStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = next;
    });
    setMicOn(next);
    reportPresence({ micOn: next });
  };

  const toggleFallbackCamera = async () => {
    if (cameraOn || screenOn) {
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
      if (previewRef.current) previewRef.current.srcObject = null;
      const wasScreen = screenOn;
      setCameraOn(false);
      setScreenOn(false);
      reportPresence({ cameraOn: false, screenSharing: false });
      if (wasScreen) return;
    }
    if (cameraOn && !screenOn) return;
    if (screenOn && !cameraOn) return;
    try {
      const camera = await navigator.mediaDevices.getUserMedia({ video: true });
      videoStreamRef.current = camera;
      setCameraOn(true);
      setScreenOn(false);
      reportPresence({ cameraOn: true, screenSharing: false });
    } catch {
      setError("Camera access was denied or unavailable. You can stay on audio and retry video.");
    }
  };

  const toggleFallbackScreen = async () => {
    if (screenOn) {
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      videoStreamRef.current = null;
      if (previewRef.current) previewRef.current.srcObject = null;
      setScreenOn(false);
      reportPresence({ screenSharing: false });
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen sharing is not supported in this browser.");
      return;
    }
    try {
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      videoStreamRef.current = display;
      setScreenOn(true);
      setCameraOn(false);
      reportPresence({ cameraOn: false, screenSharing: true });
      display.getVideoTracks()[0]?.addEventListener("ended", () => {
        videoStreamRef.current = null;
        setScreenOn(false);
        reportPresence({ screenSharing: false });
      });
    } catch {
      setError("Screen share was cancelled or denied.");
    }
  };

  const participants = room.liveParticipants;
  const drafts = starterDraftsFor(room);

  if (!joined) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 pt-4">
        <div
          data-testid="voice-room-hero"
          className="mx-auto flex max-w-[460px] flex-col items-center rounded-[22px] border border-white/10 bg-[#101013] px-6 py-6 text-center"
        >
          <RoomsOct size={84} fill="#141418" ring="rgba(255,255,255,0.2)">
            <span className="text-[40px] leading-none" aria-hidden>
              {room.emoji}
            </span>
          </RoomsOct>
          <h3 className="mt-3 text-[20px] font-extrabold lowercase tracking-tight text-white">
            {room.name}
          </h3>
          {room.purpose ? (
            <p className="mt-1 max-w-[320px] text-[13px] leading-relaxed text-[#b6bac0]">
              {room.purpose}
            </p>
          ) : null}
          <p className="mt-2 text-[11.5px] text-[#7d8288]">
            Voice room · {room.createdBy === bundle.viewerId ? "Created by you" : `Created by ${room.createdByName}`}
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#9ca0a6]">
            <Mic size={14} aria-hidden /> Mic
            <span className="mx-1 text-[#4d5156]">·</span>
            <Video size={14} aria-hidden /> Camera
            <span className="mx-1 text-[#4d5156]">·</span>
            <MonitorUp size={14} aria-hidden /> Screen
          </div>
          {error ? (
            <p
              role="alert"
              className="mt-3 w-full rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-left text-[12px] leading-snug text-red-200"
            >
              {error}
            </p>
          ) : null}
          <button
            type="button"
            disabled={joining || room.status !== "active"}
            onClick={() => void joinVoice()}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-emerald-400 px-6 text-[13px] font-extrabold text-[#04140d] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/60"
          >
            <PhoneOff size={15} className="rotate-135" aria-hidden />
            {joining ? "Checking microphone…" : "Join voice"}
          </button>
          <p className="mt-2 text-[11px] text-[#6f747a]">
            Joining does not leave your text chat. You can leave voice any time.
          </p>
          {onInsertDraft ? (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {drafts.map((draft) => (
                <button
                  key={draft}
                  type="button"
                  onClick={() => onInsertDraft(draft)}
                  className="h-8 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[11.5px] font-semibold text-[#d4d4d8] transition hover:bg-white/[0.08] hover:text-white"
                >
                  {draft}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const stage = tokenData ? (
    <LiveKitRoom
      serverUrl={tokenData.serverUrl}
      token={tokenData.token}
      connect
      audio
      video={false}
      options={{ adaptiveStream: true, dynacast: true }}
      onDisconnected={() => {
        if (joinedRef.current) {
          setTokenData(null);
          void leaveVoice("Disconnected from voice.");
        }
      }}
      onError={() => setNote("Live audio relay dropped; reconnect by leaving and joining again.")}
      className="w-full"
    >
      <RoomAudioRenderer />
      <LiveKitVoiceInner
        room={room}
        participants={participants}
        viewerId={bundle.viewerId}
        onPresence={reportPresence}
        onLeave={() => void leaveVoice("Left voice. You are still in the room chat.")}
        onCameraDenied={() =>
          setError("Camera access was denied or unavailable. You can stay on audio and retry video.")
        }
      />
    </LiveKitRoom>
  ) : (
    <FallbackVoiceInner
      room={room}
      participants={participants}
      viewerId={bundle.viewerId}
      micOn={micOn}
      cameraOn={cameraOn}
      screenOn={screenOn}
      previewRef={previewRef}
      note={note}
      error={error}
      onToggleMic={toggleFallbackMic}
      onToggleCamera={() => void toggleFallbackCamera()}
      onToggleScreen={() => void toggleFallbackScreen()}
      onLeave={() => void leaveVoice("Left voice. You are still in the room chat.")}
    />
  );

  return <div className="mx-auto w-full max-w-2xl px-4 pt-4">{stage}</div>;
}

function ParticipantStrip({
  room,
  participants,
  viewerId,
  micOn,
  cameraOn,
  screenOn,
}: {
  room: ChatRoom;
  participants: ChatRoom["liveParticipants"];
  viewerId: string;
  micOn?: boolean;
  cameraOn?: boolean;
  screenOn?: boolean;
}) {
  const list = participants.length
    ? participants
    : [
        {
          userId: viewerId,
          name: "You",
          avatarUrl: null,
          micOn: micOn ?? true,
          cameraOn: cameraOn ?? false,
          screenSharing: screenOn ?? false,
          joinedAt: new Date().toISOString(),
        },
      ];
  return (
    <div className="flex flex-wrap gap-2" data-testid="voice-room-participants">
      {list.map((person) => {
        const self = person.userId === viewerId;
        const mic = self && micOn !== undefined ? micOn : person.micOn;
        const camera = self && cameraOn !== undefined ? cameraOn : person.cameraOn;
        const screen = self && screenOn !== undefined ? screenOn : person.screenSharing;
        return (
          <div
            key={person.userId}
            className="flex min-w-[120px] items-center gap-2 rounded-2xl border border-white/10 bg-[#111114] px-2.5 py-2"
          >
            <MiniAvatar src={person.avatarUrl} name={person.name} size={30} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-bold text-white">
                {self ? "You" : person.name}
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-[#8b8f94]">
                {mic ? <Mic size={10} aria-label="Mic on" /> : <MicOff size={10} className="text-red-300" aria-label="Muted" />}
                {camera ? <Video size={10} aria-label="Camera on" /> : null}
                {screen ? <MonitorUp size={10} className="text-sky-300" aria-label="Sharing screen" /> : null}
                <span className="truncate">{room.section === "voice" ? "in voice" : "live"}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LiveKitVoiceInner({
  room,
  participants,
  viewerId,
  onPresence,
  onLeave,
  onCameraDenied,
}: {
  room: ChatRoom;
  participants: ChatRoom["liveParticipants"];
  viewerId: string;
  onPresence: (next: { micOn?: boolean; cameraOn?: boolean; screenSharing?: boolean }) => void;
  onLeave: () => void;
  onCameraDenied: () => void;
}) {
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } =
    useLocalParticipant();
  const [busy, setBusy] = useState<string | null>(null);
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: false },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    void localParticipant
      .setMicrophoneEnabled(true)
      .then(() => onPresence({ micOn: true }))
      .catch(() => onPresence({ micOn: false }));
  }, [localParticipant, onPresence]);

  const toggleMic = async () => {
    if (busy) return;
    setBusy("mic");
    try {
      const next = !isMicrophoneEnabled;
      await localParticipant.setMicrophoneEnabled(next);
      onPresence({ micOn: next });
    } finally {
      setBusy(null);
    }
  };
  const toggleCamera = async () => {
    if (busy) return;
    setBusy("camera");
    try {
      const next = !isCameraEnabled;
      await localParticipant.setCameraEnabled(next);
      onPresence({ cameraOn: next });
    } catch {
      onCameraDenied();
    } finally {
      setBusy(null);
    }
  };
  const toggleScreen = async () => {
    if (busy) return;
    setBusy("screen");
    try {
      const next = !isScreenShareEnabled;
      await localParticipant.setScreenShareEnabled(next);
      onPresence({ screenSharing: next });
    } catch {
      // User cancelled or browser denied display capture.
    } finally {
      setBusy(null);
    }
  };

  const videoTracks = tracks.filter(
    (track) => track.publication && !track.publication.isMuted,
  );

  return (
    <div
      data-testid="voice-room-live"
      className="dsr-voice-bar overflow-hidden rounded-[20px] border border-emerald-400/20 bg-[#0c1210]"
    >
      <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
        <RoomsOct size={38} fill="#111a16" ring="rgba(52,211,153,0.4)">
          <span className="text-[19px]" aria-hidden>{room.emoji}</span>
        </RoomsOct>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[13.5px] font-extrabold text-white">
            <span className="lowercase">{room.name}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> Live
            </span>
          </p>
          <p className="truncate text-[11px] text-[#8b9b93]">
            {participants.length || 1} in voice · text chat stays open below
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void toggleMic()}
            aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            aria-pressed={!isMicrophoneEnabled}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              isMicrophoneEnabled
                ? "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
                : "border-red-400/35 bg-red-500/15 text-red-200"
            }`}
          >
            {isMicrophoneEnabled ? <Mic size={16} aria-hidden /> : <MicOff size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => void toggleCamera()}
            aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
            aria-pressed={isCameraEnabled}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              isCameraEnabled
                ? "border-white bg-white text-black"
                : "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
            }`}
          >
            {isCameraEnabled ? <Video size={16} aria-hidden /> : <VideoOff size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => void toggleScreen()}
            aria-label={isScreenShareEnabled ? "Stop sharing screen" : "Share screen"}
            aria-pressed={isScreenShareEnabled}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              isScreenShareEnabled
                ? "border-sky-300/60 bg-sky-400/20 text-sky-100"
                : "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
            }`}
          >
            {isScreenShareEnabled ? <ScreenShareOff size={16} aria-hidden /> : <MonitorUp size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave voice"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3 text-[11.5px] font-extrabold text-red-100 transition hover:bg-red-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/50"
          >
            <LogOut size={14} aria-hidden /> Leave
          </button>
        </div>
      </div>
      {videoTracks.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 px-4 pb-3">
          {videoTracks.slice(0, 4).map((track) => (
            <div
              key={`${track.participant.identity}:${track.source}`}
              className="relative aspect-video overflow-hidden rounded-[12px] border border-white/10 bg-black"
            >
              <VideoTrack
                trackRef={track as TrackReference}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-1.5 left-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                {track.participant.identity === viewerId ? "You" : track.participant.name || "Member"}
                {track.source === Track.Source.ScreenShare ? " · screen" : ""}
              </span>
            </div>
          ))}
        </div>
      ) : null}
      <div className="border-t border-emerald-400/10 px-4 py-3">
        <ParticipantStrip
          room={room}
          participants={participants}
          viewerId={viewerId}
          micOn={isMicrophoneEnabled}
          cameraOn={isCameraEnabled}
          screenOn={isScreenShareEnabled}
        />
      </div>
    </div>
  );
}

function FallbackVoiceInner({
  room,
  participants,
  viewerId,
  micOn,
  cameraOn,
  screenOn,
  previewRef,
  note,
  error,
  onToggleMic,
  onToggleCamera,
  onToggleScreen,
  onLeave,
}: {
  room: ChatRoom;
  participants: ChatRoom["liveParticipants"];
  viewerId: string;
  micOn: boolean;
  cameraOn: boolean;
  screenOn: boolean;
  previewRef: React.RefObject<HTMLVideoElement | null>;
  note: string | null;
  error: string | null;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreen: () => void;
  onLeave: () => void;
}) {
  return (
    <div
      data-testid="voice-room-live"
      className="dsr-voice-bar overflow-hidden rounded-[20px] border border-emerald-400/20 bg-[#0c1210]"
    >
      <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
        <RoomsOct size={38} fill="#111a16" ring="rgba(52,211,153,0.4)">
          <span className="text-[19px]" aria-hidden>{room.emoji}</span>
        </RoomsOct>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[13.5px] font-extrabold text-white">
            <span className="lowercase">{room.name}</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> Live
            </span>
          </p>
          <p className="truncate text-[11px] text-[#8b9b93]">
            {participants.length || 1} in voice · text chat stays open below
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMic}
            aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
            aria-pressed={!micOn}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              micOn
                ? "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
                : "border-red-400/35 bg-red-500/15 text-red-200"
            }`}
          >
            {micOn ? <Mic size={16} aria-hidden /> : <MicOff size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={onToggleCamera}
            aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}
            aria-pressed={cameraOn}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              cameraOn
                ? "border-white bg-white text-black"
                : "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
            }`}
          >
            {cameraOn ? <Video size={16} aria-hidden /> : <VideoOff size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={onToggleScreen}
            aria-label={screenOn ? "Stop sharing screen" : "Share screen"}
            aria-pressed={screenOn}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
              screenOn
                ? "border-sky-300/60 bg-sky-400/20 text-sky-100"
                : "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
            }`}
          >
            {screenOn ? <ScreenShareOff size={16} aria-hidden /> : <MonitorUp size={16} aria-hidden />}
          </button>
          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave voice"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-400/35 bg-red-500/15 px-3 text-[11.5px] font-extrabold text-red-100 transition hover:bg-red-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/50"
          >
            <LogOut size={14} aria-hidden /> Leave
          </button>
        </div>
      </div>
      {(cameraOn || screenOn) ? (
        <div className="px-4 pb-3">
          <video
            ref={previewRef}
            muted
            playsInline
            autoPlay
            className="aspect-video w-full rounded-[12px] border border-white/10 bg-black object-cover"
          />
        </div>
      ) : null}
      {note ? (
        <p className="mx-4 mb-2 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11.5px] leading-snug text-[#b6bac0]">
          <Volume2 size={13} className="mt-0.5 shrink-0" aria-hidden /> {note}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mx-4 mb-2 rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[11.5px] leading-snug text-red-200">
          {error}
        </p>
      ) : null}
      <div className="border-t border-emerald-400/10 px-4 py-3">
        <ParticipantStrip
          room={room}
          participants={participants}
          viewerId={viewerId}
          micOn={micOn}
          cameraOn={cameraOn}
          screenOn={screenOn}
        />
      </div>
    </div>
  );
}
