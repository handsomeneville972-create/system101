export type CallType = "voice" | "video";
export type CallScope = "direct" | "group";
export type CallStatus =
  | "ringing"
  | "active"
  | "ended"
  | "declined"
  | "cancelled"
  | "missed"
  | "failed";

export type CallParticipantStatus =
  | "invited"
  | "joined"
  | "left"
  | "declined"
  | "missed"
  | "removed";

export type CallParticipantView = {
  userId: string;
  name: string;
  username: string | null;
  handle: string;
  avatarUrl: string | null;
  status: CallParticipantStatus;
  isModerator: boolean;
  isInitiator: boolean;
  invitedAt: string;
  respondedAt: string | null;
  joinedAt: string | null;
  leftAt: string | null;
};

export type CallSession = {
  id: string;
  conversationId: string;
  conversationKind: CallScope;
  conversationTitle: string;
  groupSlug: string | null;
  peerId: string | null;
  peerName: string | null;
  initiatorId: string | null;
  initiatorName: string;
  initiatorAvatarUrl: string | null;
  callType: CallType;
  scope: CallScope;
  status: CallStatus;
  livekitRoom: string;
  startedAt: string;
  acceptedAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
  peakParticipants: number;
  createdAt: string;
  participants: CallParticipantView[];
  myStatus: CallParticipantStatus | null;
  isModerator: boolean;
};

export type CallInviteeCandidate = {
  id: string;
  name: string;
  username: string | null;
  handle: string;
  avatarUrl: string | null;
  role: string;
  inCall: boolean;
  status: CallParticipantStatus | null;
};

export type CallHistoryMeta = {
  callId: string;
  callType: CallType;
  scope: CallScope;
  outcome: "answered" | "missed" | "declined" | "cancelled";
  status: CallStatus;
  initiatorId: string | null;
  initiatorName: string;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  conversationId: string;
};

export type CallTokenResponse = {
  token: string;
  serverUrl: string;
  roomName: string;
  expiresIn: number;
  call: {
    id: string;
    callType: CallType;
    scope: CallScope;
    conversationId: string;
    title: string;
  };
  isModerator: boolean;
};

export function callDurationLabel(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function callHistoryTitle(
  meta: Partial<CallHistoryMeta>,
  viewerId: string,
  participantCount = 0,
): { title: string; detail: string; tone: "answered" | "missed" | "outgoing" } {
  const type = meta.callType === "video" ? "Video call" : "Voice call";
  const outcome = meta.outcome ?? "answered";
  const scope = meta.scope === "group" ? "group" : "direct";
  const duration = callDurationLabel(Number(meta.durationSeconds ?? 0));
  const initiatedByMe = meta.initiatorId === viewerId;

  if (outcome === "answered") {
    if (scope === "group") {
      return {
        title: "Group call",
        detail: `${type} · ${duration}`,
        tone: "answered",
      };
    }
    return {
      title: initiatedByMe ? "Outgoing call" : "Incoming call",
      detail: `${type} · ${duration}`,
      tone: initiatedByMe ? "outgoing" : "answered",
    };
  }

  if (outcome === "declined") {
    return {
      title: scope === "group" ? "Group call declined" : initiatedByMe ? "Call declined" : "Declined call",
      detail: type,
      tone: "missed",
    };
  }

  if (outcome === "cancelled") {
    return {
      title: scope === "group" ? "Cancelled group call" : initiatedByMe ? "Cancelled call" : "Missed call",
      detail: initiatedByMe ? type : `${type} · Missed`,
      tone: initiatedByMe ? "outgoing" : "missed",
    };
  }

  return {
    title: scope === "group" ? "Missed group call" : initiatedByMe ? "Cancelled call" : "Missed call",
    detail:
      participantCount > 0 && scope === "group"
        ? `${type} · ${participantCount} invited`
        : type,
    tone: initiatedByMe ? "outgoing" : "missed",
  };
}
