"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";

export type InboxActionResult = { ok: boolean; error?: string };

export type JoinDecisionResult = InboxActionResult & {
  requestId?: string;
  decision?: "approve" | "decline";
  actorName?: string;
  groupName?: string;
};

function revalidateInbox() {
  revalidatePath("/notifications");
  revalidatePath("/home");
  revalidatePath("/", "layout");
}

async function markOwnNotificationRead(id: string) {
  const user = await getUser();
  if (!user || !id) return;
  const sb = await supabaseServer();
  await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("recipient_id", user.id)
    .is("read_at", null);
}

export async function markInboxRead(id: string): Promise<InboxActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!id) return { ok: false, error: "Missing notification." };

  const sb = await supabaseServer();
  const { error } = await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("recipient_id", user.id);

  if (error) return { ok: false, error: "Could not mark this as read." };
  revalidateInbox();
  return { ok: true };
}

export async function markInboxUnread(id: string): Promise<InboxActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!id) return { ok: false, error: "Missing notification." };

  const sb = await supabaseServer();
  const { error } = await sb
    .from("notifications")
    .update({ read_at: null })
    .eq("id", id)
    .eq("recipient_id", user.id);

  if (error) return { ok: false, error: "Could not mark this as unread." };
  revalidateInbox();
  return { ok: true };
}

export async function markAllInboxRead(): Promise<InboxActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const sb = await supabaseServer();
  const { error } = await sb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null);

  if (error) return { ok: false, error: "Could not mark everything as read." };
  revalidateInbox();
  return { ok: true };
}

/**
 * The ledger needs an actor, a group and a reason that can be shown. A missing
 * row or a request that is not pending returns an honest error, never success.
 */
export async function decideJoinRequest(input: {
  notificationId: string;
  requestId: string;
  decision: "approve" | "decline";
}): Promise<JoinDecisionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const requestId = String(input.requestId ?? "");
  const notificationId = String(input.notificationId ?? "");
  const decision = input.decision;
  if (!requestId || !notificationId) return { ok: false, error: "Missing request." };
  if (decision !== "approve" && decision !== "decline") {
    return { ok: false, error: "Unknown decision." };
  }

  const limited = await actionRateLimit("inbox.decide", user.id, {
    limit: 40,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("decide_join_request", {
    p_request: requestId,
    p_approve: decision === "approve",
    p_reason: null,
  });
  if (error) return { ok: false, error: "Could not answer this request." };

  const result = (data ?? {}) as {
    status?: string;
    applicant_name?: string;
    group_name?: string;
  };
  if (result.status === "forbidden") {
    return { ok: false, error: "Only the founder or an admin can answer this request." };
  }
  if (result.status === "already_handled") {
    return { ok: false, error: "This request was already handled." };
  }
  if (result.status !== "approved" && result.status !== "denied") {
    return { ok: false, error: "Could not answer this request." };
  }

  await markOwnNotificationRead(notificationId);
  revalidateInbox();

  return {
    ok: true,
    requestId,
    decision,
    actorName: result.applicant_name ?? "Applicant",
    groupName: result.group_name ?? "the group",
  };
}

/**
 * Reverse an approval or decline. Founder and admins can undo while the
 * request is still the latest decision. Approval undo removes the member row
 * that the approval added.
 */
export async function undoJoinDecision(input: {
  notificationId: string;
  requestId: string;
}): Promise<JoinDecisionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const requestId = String(input.requestId ?? "");
  if (!requestId) return { ok: false, error: "Missing request." };

  const limited = await actionRateLimit("inbox.undo", user.id, {
    limit: 40,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("undo_join_decision", {
    p_request: requestId,
  });
  if (error) return { ok: false, error: "Could not undo this decision." };
  const result = (data ?? {}) as { status?: string };
  if (result.status === "forbidden") {
    return { ok: false, error: "Only the founder or an admin can undo this." };
  }
  if (result.status === "already_open") {
    return { ok: false, error: "This request is already open." };
  }
  if (result.status === "pending_exists") {
    return { ok: false, error: "That person already has another open request." };
  }
  if (result.status !== "reopened") {
    return { ok: false, error: "Could not undo this decision." };
  }

  revalidateInbox();
  return { ok: true, requestId };
}
