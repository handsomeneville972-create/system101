import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { rememberAccountFromSession } from "@/lib/account-switcher";
import { RATE_LIMITS, rateLimit, requestIp } from "@/lib/rate-limit";
import { tooManyRequests } from "@/lib/http";

export const maxDuration = 15;

const NO_STORE = { "Cache-Control": "no-store" };

type AuthErrorKind =
  | "cancelled"
  | "expired"
  | "exists"
  | "unconfirmed"
  | "oauth"
  | "auth";

/**
 * `next` must stay on this origin and inside the app. Auth routes are rejected
 * so a stale callback can never bounce someone back into a form, except the
 * password-recovery screen which is a legitimate post-callback destination.
 */
function callbackNext(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  if (value === "/auth") return null;
  if (value.startsWith("/auth/") && value !== "/auth/reset-password") {
    return null;
  }
  return value;
}

function errorRedirect(
  origin: string,
  kind: AuthErrorKind,
  from: string | null,
  next: string | null
) {
  const signup = from === "signup" && kind !== "unconfirmed";
  const url = new URL(signup ? "/auth/sign-up" : "/auth/sign-in", origin);
  url.searchParams.set("error", kind);

  // A recovery link cannot be retried from the sign-in form, so do not carry
  // that destination through an error.
  if (next && next !== "/auth/reset-password") {
    url.searchParams.set("next", next);
  }

  return NextResponse.redirect(url, { headers: NO_STORE });
}

function classifyQueryError(error: string, code: string, description: string) {
  const text = `${error} ${code} ${description}`.toLowerCase();

  if (error === "access_denied" || text.includes("access_denied")) {
    return "cancelled" as const;
  }
  if (
    code === "email_not_confirmed" ||
    text.includes("email not confirmed")
  ) {
    return "unconfirmed" as const;
  }
  if (
    code === "identity_already_exists" ||
    code === "email_exists" ||
    code === "user_already_exists" ||
    code === "identity_exists" ||
    text.includes("already been registered") ||
    text.includes("already exists")
  ) {
    return "exists" as const;
  }
  if (
    code === "otp_expired" ||
    code === "bad_code_verifier" ||
    code === "bad_oauth_state" ||
    text.includes("expired")
  ) {
    return "expired" as const;
  }
  if (
    code === "provider_disabled" ||
    code === "provider_not_enabled" ||
    code === "server_error" ||
    text.includes("provider") ||
    text.includes("oauth")
  ) {
    return "oauth" as const;
  }
  return "auth" as const;
}

function classifyExchangeError(message: string) {
  const text = message.toLowerCase();

  if (
    text.includes("code verifier") ||
    text.includes("code challenge") ||
    text.includes("flow state") ||
    text.includes("invalid_grant") ||
    text.includes("expired") ||
    text.includes("already used")
  ) {
    return "expired" as const;
  }
  if (text.includes("email not confirmed")) {
    return "unconfirmed" as const;
  }
  if (text.includes("already") || text.includes("identity exists")) {
    return "exists" as const;
  }
  if (
    text.includes("invalid_client") ||
    text.includes("unauthorized_client") ||
    text.includes("provider") ||
    text.includes("oauth")
  ) {
    return "oauth" as const;
  }
  return "auth" as const;
}

/** Profile state decides whether onboarding is still required. */
async function destination(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  next: string | null
) {
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;

  const { data: sessionData } = await sb.auth.getSession();
  const session = sessionData.session;
  if (session?.refresh_token) {
    await rememberAccountFromSession({
      userId: user.id,
      email: user.email ?? null,
      refreshToken: session.refresh_token,
      metadata: (user.user_metadata ?? {}) as Record<string, unknown>,
    }).catch(() => {});
  }

  if (next) return next;

  const { data: profile } = await sb
    .from("profiles")
    .select("interest")
    .eq("id", user.id)
    .maybeSingle();

  return profile?.interest ? "/home" : "/onboarding";
}

export async function GET(request: Request) {
  const limited = rateLimit(
    `auth.callback:${requestIp(request.headers)}`,
    RATE_LIMITS.authCallback
  );
  if (!limited.ok) return tooManyRequests(limited);

  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = callbackNext(searchParams.get("next"));
  const from = searchParams.get("from");
  const providerError = searchParams.get("error");
  const errorCode = searchParams.get("error_code") ?? "";
  const errorDescription = searchParams.get("error_description") ?? "";

  const sb = await supabaseServer();

  // A duplicate callback (refresh, second tab, or back button after success)
  // has no code but already has a session. Treat it as success.
  if (!code) {
    if (providerError) {
      return errorRedirect(
        origin,
        classifyQueryError(providerError, errorCode, errorDescription),
        from,
        next
      );
    }

    const target = await destination(sb, next);
    if (target) {
      return NextResponse.redirect(`${origin}${target}`, {
        headers: NO_STORE,
      });
    }

    return errorRedirect(origin, "expired", from, next);
  }

  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) {
    // The code may have been consumed by another tab while this request was in
    // flight. If the cookie session is valid, the outcome is still success.
    const target = await destination(sb, next);
    if (target) {
      return NextResponse.redirect(`${origin}${target}`, {
        headers: NO_STORE,
      });
    }

    return errorRedirect(
      origin,
      classifyExchangeError(error.message),
      from,
      next
    );
  }

  const target = await destination(sb, next);
  if (!target) {
    return errorRedirect(origin, "auth", from, next);
  }

  return NextResponse.redirect(`${origin}${target}`, { headers: NO_STORE });
}
