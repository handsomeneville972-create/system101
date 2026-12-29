"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { requireUser } from "@/lib/auth";
import { INTERESTS } from "@/lib/domain";
import { verifyMinimumAge } from "@/lib/age";
import { actionRateLimit } from "@/lib/action-limit";
import { checkUsername, usernameError } from "@/lib/username";
import {
  clearActiveAuthCookies,
  clearSavedAccountRecords,
  readSavedAccountRecords,
  rememberAccountFromSession,
  removeSavedAccount,
  upsertSavedAccount,
} from "@/lib/account-switcher";

export type OnboardingState = { error?: string };

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  await clearSavedAccountRecords();
  redirect("/");
}

export async function rememberAccountSession(input: {
  accessToken?: string;
  refreshToken?: string;
}): Promise<{ ok: boolean }> {
  const accessToken = String(input.accessToken ?? "");
  const refreshToken = String(input.refreshToken ?? "");
  if (!accessToken || !refreshToken) return { ok: false };
  const admin = supabaseAdmin();
  const { data, error } = await admin.auth.getUser(accessToken);
  if (error || !data.user) return { ok: false };
  await rememberAccountFromSession({
    userId: data.user.id,
    email: data.user.email ?? null,
    refreshToken,
    metadata: (data.user.user_metadata ?? {}) as Record<string, unknown>,
  });
  return { ok: true };
}

export async function addAccount() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getSession();
  const session = data.session;
  if (session?.user && session.refresh_token) {
    await rememberAccountFromSession({
      userId: session.user.id,
      email: session.user.email ?? null,
      refreshToken: session.refresh_token,
      metadata: (session.user.user_metadata ?? {}) as Record<string, unknown>,
    });
  }
  // Park the session locally without revoking its refresh token server-side.
  await clearActiveAuthCookies();
  redirect("/auth/sign-in?add=1&next=/home");
}

export async function switchAccount(userId: string): Promise<{ ok: boolean; error?: string }> {
  const target = String(userId ?? "");
  if (!target) return { ok: false, error: "Account not found." };
  const records = await readSavedAccountRecords();
  const saved = records.find((entry) => entry.userId === target);
  if (!saved) return { ok: false, error: "Account not found on this device." };

  try {
    const sb = await supabaseServer();

    // Persist the active account's latest refresh token before replacing the
    // Supabase cookie. Server-side refreshes rotate that token.
    const { data: currentData } = await sb.auth.getSession();
    const current = currentData.session;
    if (current?.user && current.refresh_token && current.user.id !== target) {
      await rememberAccountFromSession({
        userId: current.user.id,
        email: current.user.email ?? null,
        refreshToken: current.refresh_token,
        metadata: (current.user.user_metadata ?? {}) as Record<string, unknown>,
      }).catch(() => {});
    }

    const { data, error } = await sb.auth.refreshSession({
      refresh_token: saved.refreshToken,
    });
    if (error || !data.session || !data.user || data.user.id !== target) {
      await removeSavedAccount(target);
      return { ok: false, error: "Session expired. Sign in to this account again." };
    }
    await upsertSavedAccount({
      ...saved,
      refreshToken: data.session.refresh_token ?? saved.refreshToken,
      email: data.user.email ?? saved.email,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not switch accounts. Try signing in again." };
  }
}

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const user = await requireUser();
  const limited = await actionRateLimit("onboarding.complete", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const sb = await supabaseServer();
  const { data: profileGate } = await sb
    .from("profiles")
    .select("age_gate_required, age_verified_at")
    .eq("id", user.id)
    .maybeSingle();
  const requiresAgeVerification = Boolean(
    profileGate?.age_gate_required && !profileGate?.age_verified_at,
  );
  let verifiedBirthDate: string | null = null;
  if (requiresAgeVerification) {
    const ageCheck = verifyMinimumAge(String(formData.get("birth_date") ?? ""));
    if (!ageCheck.ok) return { error: ageCheck.error };
    verifiedBirthDate = ageCheck.birthDate;
  }

  const displayName = String(formData.get("display_name") ?? "").trim();
  const interest = String(formData.get("interest") ?? "").trim();
  const goals = String(formData.get("goals") ?? "").trim();
  const usernameCheck = checkUsername(String(formData.get("username") ?? ""));

  if (!displayName || displayName.length > 60) {
    return { error: "Display name is required (60 characters max)." };
  }
  if (!usernameCheck.ok) return { error: usernameError(usernameCheck) };
  if (!INTERESTS.some((p) => p.slug === interest)) {
    return { error: "Pick a valid interest." };
  }
  if (goals.length > 200) return { error: "Goals are too long." };

  const { data, error } = await sb.rpc("set_username", {
    p_username: usernameCheck.username,
  });
  if (error) return { error: error.message };

  const usernameResult = (data ?? {}) as {
    status?: string;
    next_change_at?: string | null;
  };
  if (usernameResult.status === "taken") return { error: "That username is taken." };
  if (usernameResult.status === "reserved") return { error: "That username is reserved." };
  if (usernameResult.status === "invalid") {
    return { error: usernameError({ ok: false, username: usernameCheck.username, reason: "format" }) };
  }
  if (usernameResult.status === "cooldown") {
    return {
      error: `You can change your username again on ${
        usernameResult.next_change_at ? dateLabel(usernameResult.next_change_at) : "a later date"
      }.`,
    };
  }
  if (
    usernameResult.status !== "ok" &&
    usernameResult.status !== "unchanged"
  ) {
    return { error: "Could not save your username." };
  }

  const { error: profileError } = await sb
    .from("profiles")
    .update({
      display_name: displayName,
      interest,
      goals: goals || null,
    })
    .eq("id", user.id);
  if (profileError) return { error: profileError.message };

  if (requiresAgeVerification && verifiedBirthDate) {
    const verifiedAt = new Date().toISOString();
    const admin = supabaseAdmin();
    const { data: authUser } = await admin.auth.admin.getUserById(user.id);
    const appMetadata = {
      ...((authUser.user?.app_metadata ?? {}) as Record<string, unknown>),
      birth_date: verifiedBirthDate,
      age_verified_at: verifiedAt,
    };
    const { error: metaError } = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: appMetadata,
    });
    if (metaError) return { error: "Could not save age verification. Try again." };
    const { error: gateError } = await admin
      .from("profiles")
      .update({ age_verified_at: verifiedAt })
      .eq("id", user.id);
    if (gateError) return { error: "Could not save age verification. Try again." };
  }

  revalidatePath("/home");
  revalidatePath("/onboarding");
  redirect("/home");
}
