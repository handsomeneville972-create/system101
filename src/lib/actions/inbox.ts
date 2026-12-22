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
  const { data: request, error: requestError } = await sb
    .from("join_requests")
    .select("id,group_id,user_id,status")
    .eq("id", requestId)
    .maybeSingle();

  if (requestError || !request) return { ok: false, error: "Request not found." };
  if (request.status !== "pending") {
    return { ok: false, error: "This request was already handled." };
  }

  const { data: group, error: groupError } = await sb
    .from("groups")
    .select("id,name,slug,leader_id")
    .eq("id", request.group_id)
    .maybeSingle();

  if (groupError || !group) return { ok: false, error: "Group not found." };
  if (group.leader_id !== user.id) {
    return { ok: false, error: "Only the group leader can answer this request." };
  }

  const { data: profile } = await sb
    .from("profiles")
    .select("display_name,username")
    .eq("id", request.user_id)
    .maybeSingle();

  const actorName =
    profile?.display_name?.trim() || profile?.username || "The applicant";

  if (decision === "approve") {
    const { data: approved, error: statusError } = await sb
      .from("join_requests")
      .update({
        status: "approved",
        decided_at: new Date().toISOString(),
        outcome_reason: null,
      })
      .eq("id", requestId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (statusError) return { ok: false, error: "Could not approve this request." };
    if (!approved) return { ok: false, error: "This request was already handled." };

    const { error: memberError } = await sb
      .from("group_members")
      .insert({ group_id: request.group_id, user_id: request.user_id, role: "member" });

    if (memberError && memberError.code !== "23505") {
      // Put the request back so the card does not claim a member that is not in.
      await sb
        .from("join_requests")
        .update({ status: "pending", decided_at: null })
        .eq("id", requestId);
      return { ok: false, error: "Could not add this member to the group." };
    }
  } else {
    const { data: denied, error: statusError } = await sb
      .from("join_requests")
      .update({
        status: "denied",
        decided_at: new Date().toISOString(),
        outcome_reason: "Declined by the group leader.",
      })
      .eq("id", requestId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (statusError) return { ok: false, error: "Could not decline this request." };
    if (!denied) return { ok: false, error: "This request was already handled." };
  }

  await markOwnNotificationRead(notificationId);
  revalidateInbox();

  return {
    ok: true,
    requestId,
    decision,
    actorName,
    groupName: group.name as string,
  };
}

/**
 * Reverse an approval or a decline. Only the group leader and only while the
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
  const { data: request } = await sb
    .from("join_requests")
    .select("id,group_id,user_id,status")
    .eq("id", requestId)
    .maybeSingle();

  if (!request) return { ok: false, error: "Request not found." };
  if (request.status === "pending") {
    return { ok: false, error: "This request is already open." };
  }

  const { data: group } = await sb
    .from("groups")
    .select("leader_id,name")
    .eq("id", request.group_id)
    .maybeSingle();
  if (!group || group.leader_id !== user.id) {
    return { ok: false, error: "Only the group leader can undo this." };
  }

  if (request.status === "approved") {
    const { error: removeError } = await sb
      .from("group_members")
      .delete()
      .eq("group_id", request.group_id)
      .eq("user_id", request.user_id)
      .eq("role", "member");
    if (removeError) return { ok: false, error: "Could not remove the member." };
  }

  const { data: reopened, error } = await sb
    .from("join_requests")
    .update({ status: "pending", decided_at: null, outcome_reason: null })
    .eq("id", requestId)
    .neq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not undo this decision." };
  if (!reopened) return { ok: false, error: "This request is already open." };

  revalidateInbox();
  return { ok: true, requestId };
}
