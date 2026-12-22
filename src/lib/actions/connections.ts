"use server";

import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";

export type NetworkState = { error?: string; networked?: boolean };

/** Toggle a two-way network link with another member. */
export async function toggleNetwork(peerId: string): Promise<NetworkState> {
  const user = await getUser();
  if (!user) return { error: "Sign in to network." };
  if (!peerId) return { error: "Member not found." };
  if (peerId === user.id) return { error: "That is your row." };

  const limited = await actionRateLimit("connections.toggle", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("toggle_network", { p_peer: peerId });
  if (error) {
    console.error("[connections] toggle failed", error.message);
    return { error: "Could not update your network." };
  }

  const status = (data as { status?: string } | null)?.status;
  if (status === "networked") return { networked: true };
  if (status === "removed") return { networked: false };
  if (status === "self") return { error: "That is your row." };
  if (status === "not_found") return { error: "Member not found." };
  return { error: "Could not update your network." };
}
