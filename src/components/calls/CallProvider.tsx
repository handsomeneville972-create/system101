"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  cancelCall as cancelCallAction,
  endCallForAll as endCallForAllAction,
  inviteCallParticipants as inviteCallParticipantsAction,
  joinCall as joinCallAction,
  leaveCall as leaveCallAction,
  listCallActivityAction,
  listCallInviteesAction,
  removeCallParticipant as removeCallParticipantAction,
  respondToCall as respondToCallAction,
  startCall as startCallAction,
} from "@/lib/actions/calls";
import type {
  CallInviteeCandidate,
  CallSession,
  CallType,
} from "@/lib/calls";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { IncomingCallOverlay } from "./IncomingCallOverlay";
import { OutgoingCallOverlay } from "./OutgoingCallOverlay";
import { ActiveCallOverlay } from "./ActiveCallOverlay";
import { useRingtone } from "./use-ringtone";

type CallViewer = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

type CallContextValue = {
  viewer: CallViewer;
  calls: CallSession[];
  session: CallSession | null;
  sessionPhase: "outgoing" | "active" | null;
  incoming: CallSession | null;
  startCall: (input: {
    conversationId?: string | null;
    peerId?: string | null;
    callType: CallType;
  }) => Promise<{ ok: boolean; error?: string }>;
  acceptIncoming: (callId: string) => Promise<void>;
  declineIncoming: (callId: string) => Promise<void>;
  joinCall: (callId: string) => Promise<void>;
  cancelOutgoing: (callId: string) => Promise<void>;
  leaveActive: () => Promise<void>;
  endCallForAll: () => Promise<void>;
  removeParticipant: (userId: string) => Promise<void>;
  inviteParticipants: (userIds: string[]) => Promise<{ ok: boolean; error?: string }>;
  loadInvitees: (callId: string) => Promise<CallInviteeCandidate[]>;
  refreshCalls: () => Promise<void>;
  callForConversation: (conversationId: string | null | undefined) => CallSession | null;
  notify: (message: string) => void;
};

const CallContext = createContext<CallContextValue | null>(null);

export function useCall(): CallContextValue {
  const value = useContext(CallContext);
  if (!value) {
    throw new Error("useCall must be used inside CallProvider");
  }
  return value;
}

function upsertCall(list: CallSession[], session: CallSession): CallSession[] {
  const exists = list.some((item) => item.id === session.id);
  return exists
    ? list.map((item) => (item.id === session.id ? session : item))
    : [session, ...list];
}

export function CallProvider({
  viewer,
  children,
}: {
  viewer: CallViewer;
  children: ReactNode;
}) {
  const [calls, setCalls] = useState<CallSession[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [dismissedInvites, setDismissedInvites] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<string | null>(null);
  const refreshingRef = useRef(false);
  const refreshQueuedRef = useRef(false);
  const refreshRef = useRef<() => Promise<void>>(async () => {});
  const toastTimer = useRef<number | null>(null);
  const previousSessionId = useRef<string | null>(null);

  const signalCallEnded = useCallback(() => {
    // Realtime can deliver the history insert slightly after the action
    // response; a few delayed pings keep the open timeline in sync.
    for (const delay of [0, 900, 2200]) {
      window.setTimeout(() => window.dispatchEvent(new Event("ds:call-ended")), delay);
    }
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const refreshCalls = useCallback(async () => {
    if (refreshingRef.current) {
      refreshQueuedRef.current = true;
      return;
    }
    refreshingRef.current = true;
    try {
      const next = await listCallActivityAction();
      setCalls(next);
    } catch {
      // Reconnect/poll retries.
    } finally {
      refreshingRef.current = false;
      if (refreshQueuedRef.current) {
        refreshQueuedRef.current = false;
        void refreshRef.current();
      }
    }
  }, []);

  useEffect(() => {
    refreshRef.current = refreshCalls;
  }, [refreshCalls]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refreshCalls(), 0);
    return () => window.clearTimeout(timer);
  }, [refreshCalls]);

  // Supabase Realtime: call rows and participant rows are filtered by RLS to
  // conversations the viewer belongs to.
  useEffect(() => {
    const sb = supabaseBrowser();
    let timer: number | null = null;
    const schedule = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => void refreshCalls(), 180);
    };
    const channel = sb
      .channel(`calls:${viewer.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "calls" },
        schedule,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "call_participants" },
        schedule,
      )
      .subscribe();
    const onFocus = () => void refreshCalls();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refreshCalls();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      void sb.removeChannel(channel);
    };
  }, [refreshCalls, viewer.id]);

  const hasLiveCalls = calls.some(
    (call) => call.status === "ringing" || call.status === "active",
  );
  useEffect(() => {
    const timer = window.setInterval(
      () => void refreshCalls(),
      hasLiveCalls ? 6000 : 30000,
    );
    return () => window.clearInterval(timer);
  }, [hasLiveCalls, refreshCalls]);

  const session = useMemo(() => {
    if (!sessionId) return null;
    const current = calls.find((call) => call.id === sessionId);
    if (!current) return null;
    const stillIn =
      (current.status === "ringing" || current.status === "active") &&
      current.myStatus === "joined";
    return stillIn ? current : null;
  }, [calls, sessionId]);

  const sessionPhase: "outgoing" | "active" | null = session
    ? session.status === "active" && session.myStatus === "joined"
      ? "active"
      : session.status === "ringing" && session.myStatus === "joined"
        ? "outgoing"
        : null
    : null;

  useEffect(() => {
    const ended = Boolean(previousSessionId.current) && !session;
    previousSessionId.current = session?.id ?? null;
    if (!ended) return;
    const timer = window.setTimeout(signalCallEnded, 450);
    return () => window.clearTimeout(timer);
  }, [session, signalCallEnded]);

  const incoming = useMemo(
    () =>
      calls.find(
        (call) =>
          (call.status === "ringing" || call.status === "active") &&
          call.myStatus === "invited" &&
          call.initiatorId !== viewer.id &&
          call.id !== sessionId &&
          !dismissedInvites.has(call.id),
      ) ?? null,
    [calls, dismissedInvites, sessionId, viewer.id],
  );

  useRingtone(
    !sessionPhase && incoming ? "incoming" : sessionPhase === "outgoing" ? "outgoing" : null,
  );

  const dismissInvite = useCallback((callId: string) => {
    setDismissedInvites((prev) => {
      const next = new Set(prev);
      next.add(callId);
      return next;
    });
  }, []);

  const startCall = useCallback<CallContextValue["startCall"]>(
    async (input) => {
      try {
        const result = await startCallAction(input);
        if (!result.ok) {
          notify(result.error);
          return { ok: false, error: result.error };
        }
        if (result.session) {
          setCalls((prev) => upsertCall(prev, result.session!));
          if (
            result.session.myStatus === "joined" &&
            (result.session.status === "ringing" || result.session.status === "active")
          ) {
            setDismissedInvites((prev) => {
              const next = new Set(prev);
              next.delete(result.session!.id);
              return next;
            });
            setSessionId(result.session.id);
          }
        }
        void refreshCalls();
        return { ok: true };
      } catch {
        notify("Could not start this call. Try again.");
        return { ok: false, error: "Could not start this call. Try again." };
      }
    },
    [notify, refreshCalls],
  );

  const acceptIncoming = useCallback(
    async (callId: string) => {
      try {
        const result = await respondToCallAction(callId, true);
        if (!result.ok) {
          notify(result.error);
          if (/ended|not invited|removed/i.test(result.error)) dismissInvite(callId);
          return;
        }
        dismissInvite(callId);
        if (result.session) {
          setCalls((prev) => upsertCall(prev, result.session!));
          if (result.session.myStatus === "joined") setSessionId(callId);
        }
        void refreshCalls();
      } catch {
        notify("Could not join this call.");
      }
    },
    [dismissInvite, notify, refreshCalls],
  );

  const declineIncoming = useCallback(
    async (callId: string) => {
      dismissInvite(callId);
      try {
        const result = await respondToCallAction(callId, false);
        if (!result.ok) notify(result.error);
      } catch {
        notify("Could not decline this call.");
      }
      signalCallEnded();
      void refreshCalls();
    },
    [dismissInvite, notify, refreshCalls, signalCallEnded],
  );

  const joinCall = useCallback(
    async (callId: string) => {
      try {
        const result = await joinCallAction(callId);
        if (!result.ok) {
          notify(result.error);
          return;
        }
        dismissInvite(callId);
        if (result.session) {
          setCalls((prev) => upsertCall(prev, result.session!));
          setSessionId(callId);
        }
        void refreshCalls();
      } catch {
        notify("Could not join this call.");
      }
    },
    [dismissInvite, notify, refreshCalls],
  );

  const cancelOutgoing = useCallback(
    async (callId: string) => {
      setSessionId(null);
      setCalls((prev) => prev.filter((call) => call.id !== callId));
      try {
        const result = await cancelCallAction(callId);
        if (!result.ok) notify(result.error);
      } catch {
        notify("Could not cancel this call.");
      }
      signalCallEnded();
      void refreshCalls();
    },
    [notify, refreshCalls, signalCallEnded],
  );

  const leaveActive = useCallback(async () => {
    const callId = sessionId;
    setSessionId(null);
    if (!callId) return;
    setCalls((prev) =>
      prev.map((call) =>
        call.id === callId
          ? {
              ...call,
              myStatus: "left",
              participants: call.participants.map((entry) =>
                entry.userId === viewer.id ? { ...entry, status: "left" } : entry,
              ),
            }
          : call,
      ),
    );
    try {
      const result = await leaveCallAction(callId);
      if (!result.ok) notify(result.error);
      if (result.ok && result.callEnded) {
        setCalls((prev) => prev.filter((call) => call.id !== callId));
      }
    } catch {
      notify("Could not leave this call.");
    }
    signalCallEnded();
    void refreshCalls();
  }, [notify, refreshCalls, sessionId, signalCallEnded, viewer.id]);

  const endCallForAll = useCallback(async () => {
    const callId = sessionId;
    setSessionId(null);
    if (!callId) return;
    setCalls((prev) => prev.filter((call) => call.id !== callId));
    try {
      const result = await endCallForAllAction(callId);
      if (!result.ok) notify(result.error);
    } catch {
      notify("Could not end this call.");
    }
    signalCallEnded();
    void refreshCalls();
  }, [notify, refreshCalls, sessionId, signalCallEnded]);

  const removeParticipant = useCallback(
    async (userId: string) => {
      const callId = sessionId;
      if (!callId) return;
      try {
        const result = await removeCallParticipantAction(callId, userId);
        if (!result.ok) notify(result.error);
      } catch {
        notify("Could not remove that participant.");
      }
      void refreshCalls();
    },
    [notify, refreshCalls, sessionId],
  );

  const inviteParticipants = useCallback(
    async (userIds: string[]) => {
      const callId = sessionId;
      if (!callId) return { ok: false, error: "Call not found." };
      try {
        const result = await inviteCallParticipantsAction(callId, userIds);
        if (!result.ok) {
          notify(result.error);
          return { ok: false, error: result.error };
        }
        if (result.session) setCalls((prev) => upsertCall(prev, result.session!));
        void refreshCalls();
        return { ok: true };
      } catch {
        notify("Could not invite those people.");
        return { ok: false, error: "Could not invite those people." };
      }
    },
    [notify, refreshCalls, sessionId],
  );

  const loadInvitees = useCallback(async (callId: string) => {
    try {
      return await listCallInviteesAction(callId);
    } catch {
      return [];
    }
  }, []);

  const callForConversation = useCallback(
    (conversationId: string | null | undefined) => {
      if (!conversationId) return null;
      return (
        calls.find(
          (call) =>
            call.conversationId === conversationId &&
            (call.status === "ringing" || call.status === "active") &&
            call.myStatus !== "left" &&
            call.myStatus !== "declined" &&
            call.myStatus !== "removed",
        ) ?? null
      );
    },
    [calls],
  );

  const value = useMemo<CallContextValue>(
    () => ({
      viewer,
      calls,
      session,
      sessionPhase,
      incoming,
      startCall,
      acceptIncoming,
      declineIncoming,
      joinCall,
      cancelOutgoing,
      leaveActive,
      endCallForAll,
      removeParticipant,
      inviteParticipants,
      loadInvitees,
      refreshCalls,
      callForConversation,
      notify,
    }),
    [
      acceptIncoming,
      callForConversation,
      calls,
      cancelOutgoing,
      declineIncoming,
      endCallForAll,
      incoming,
      inviteParticipants,
      joinCall,
      leaveActive,
      loadInvitees,
      notify,
      refreshCalls,
      removeParticipant,
      session,
      sessionPhase,
      startCall,
      viewer,
    ],
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      {incoming && !sessionPhase ? (
        <IncomingCallOverlay
          call={incoming}
          onAccept={() => void acceptIncoming(incoming.id)}
          onDecline={() => void declineIncoming(incoming.id)}
        />
      ) : null}
      {session && sessionPhase === "outgoing" ? (
        <OutgoingCallOverlay
          call={session}
          onCancel={() => void cancelOutgoing(session.id)}
        />
      ) : null}
      {session && sessionPhase === "active" ? (
        <ActiveCallOverlay
          call={session}
          onLeave={() => void leaveActive()}
          onEndForAll={() => void endCallForAll()}
          onRemoveParticipant={(userId) => void removeParticipant(userId)}
          onInvite={(userIds) => inviteParticipants(userIds)}
          loadInvitees={loadInvitees}
          onRefresh={() => void refreshCalls()}
        />
      ) : null}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[130] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-white/15 bg-[#1a1a1e] px-4 py-2 text-center text-[13px] font-medium text-white shadow-2xl md:bottom-8"
        >
          {toast}
        </div>
      ) : null}
    </CallContext.Provider>
  );
}
