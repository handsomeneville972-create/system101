import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseFetch } from "@/lib/supabase-fetch";

const PROTECTED = [
  "/home",
  "/bookmarks",
  "/profile",
  "/network",
  "/messages",
  "/notifications",
  "/groups/new",
  "/onboarding",
  "/settings",
  "/plans",
  "/search",
  "/admin",
  "/ebooku",
  "/decourse/upload",
  "/dashboard",
  "/apps",
  "/keenlea",
];

const INTERNAL_USER_ID = "x-ds-user-id";
const INTERNAL_USER_EMAIL = "x-ds-user-email";
const INTERNAL_AUTH_CHECKED = "x-ds-auth-checked";

type CookieToSet = { name: string; value: string; options: CookieOptions };

function isProtected(path: string) {
  return PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));
}

function isPublicProfilePath(path: string) {
  return (
    path === "/profile" ||
    path.startsWith("/profile/") ||
    /^\/(?:@|%40)[^/]+\/?$/i.test(path)
  );
}

/**
 * New accounts must confirm they meet the minimum age during onboarding.
 * Enforce the gate in the proxy so the redirect is a real HTTP redirect before
 * any authenticated page shell streams. Existing profiles default to false.
 */
async function ageGateRedirect(
  request: NextRequest,
  userId: string,
  cookiesToSet: CookieToSet[],
) {
  const path = request.nextUrl.pathname;
  if (path === "/onboarding" || isPublicProfilePath(path)) {
    return null;
  }
  const { data, error } = await supabaseAdmin()
    .from("profiles")
    .select("age_gate_required, age_verified_at")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data?.age_gate_required || data.age_verified_at) return null;
  const url = request.nextUrl.clone();
  url.pathname = "/onboarding";
  url.search = "?age=1";
  return withCookies(NextResponse.redirect(url), cookiesToSet);
}

function hasAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"));
}

function signInRedirect(request: NextRequest) {
  const url = request.nextUrl.clone();
  const path = request.nextUrl.pathname;
  url.pathname = "/auth/sign-in";
  url.search = "";
  url.searchParams.set("next", `${path}${request.nextUrl.search}`);
  return NextResponse.redirect(url);
}

/**
 * Old `/?mode=signin` and `/?mode=signup` links predate the landing split.
 * Send them to the real auth routes so the landing page stays a landing page.
 */
function legacyAuthRedirect(request: NextRequest) {
  if (request.nextUrl.pathname !== "/") return null;

  const mode = request.nextUrl.searchParams.get("mode");
  if (mode !== "signin" && mode !== "signup") return null;

  const url = request.nextUrl.clone();
  url.pathname = mode === "signup" ? "/auth/sign-up" : "/auth/sign-in";
  url.search = "";

  const next = request.nextUrl.searchParams.get("next");
  const error = request.nextUrl.searchParams.get("error");
  if (next) url.searchParams.set("next", next);
  if (error) url.searchParams.set("error", error);

  return NextResponse.redirect(url);
}

/** Recovery links require a session; without one, restart at sign in. */
function recoveryRedirect(request: NextRequest) {
  if (request.nextUrl.pathname !== "/auth/reset-password") return null;
  const url = request.nextUrl.clone();
  url.pathname = "/auth/sign-in";
  url.search = "";
  url.searchParams.set("error", "auth");
  return NextResponse.redirect(url);
}

const UUID_APP_PATH =
  /^\/apps\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;

const APP_DETAIL_PATH = /^\/apps\/([^/]+)\/?$/;

/** `/apps/publish` is a product route, not a listing slug. */
const APP_STATIC_SLUGS = new Set(["publish"]);

/**
 * Listings are canonical at their slug. Old shared links use the app UUID,
 * so resolve those to a real 308 at the proxy instead of a page-level redirect
 * (which cacheComponents streams as a 200 with a meta refresh).
 *
 * Only live rows redirect: unpaid UUIDs stay owner-only on the detail page.
 */
async function appUuidRedirect(request: NextRequest) {
  const matched = request.nextUrl.pathname.match(UUID_APP_PATH);
  if (!matched) return null;

  const { data } = await supabaseAdmin()
    .from("apps")
    .select("slug")
    .eq("id", matched[1])
    .in("status", ["approved", "live_under_review"])
    .maybeSingle();

  if (!data?.slug) return null;

  const url = request.nextUrl.clone();
  url.pathname = `/apps/${data.slug}`;
  return NextResponse.redirect(url, 308);
}

/**
 * Unknown and removed listings must answer with a real 404. With
 * cacheComponents, `notFound()` in the dynamic segment streams a 200 shell and
 * only marks the page noindex. Resolve existence before rendering instead.
 *
 * Unpaid rows pass through on purpose: the page still hides them from everyone
 * but the owner, and owner previews use the unpaid slug.
 */
async function appMissing(request: NextRequest) {
  const matched = request.nextUrl.pathname.match(APP_DETAIL_PATH);
  if (!matched) return null;

  const slug = matched[1];
  if (APP_STATIC_SLUGS.has(slug)) return null;
  // UUID links get their own lookup above; unpaid rows keep the page-level fallback.
  if (UUID_APP_PATH.test(request.nextUrl.pathname)) return null;

  const { data, error } = await supabaseAdmin()
    .from("apps")
    .select("id")
    .eq("slug", slug)
    .is("removed_at", null)
    .maybeSingle();

  // Never 404 a real listing because Supabase hiccuped; the page still guards it.
  if (error || data) return null;

  // The target matches no route, so the router answers with its prerendered
  // not-found page and a real 404 status. The URL bar keeps the listing URL.
  return NextResponse.rewrite(new URL("/apps/404/not-found", request.url));
}

const PROFILE_HANDLE_PATH = /^\/@([^/]+)\/?$/;
const LEGACY_PROFILE_PATH = /^\/u\/([^/]+)\/?$/;
const UUID_PROFILE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function canonicalProfileRedirect(request: NextRequest, username: string) {
  const url = request.nextUrl.clone();
  url.pathname = `/@${username.toLowerCase()}`;
  return NextResponse.redirect(url, 308);
}

/**
 * Canonical profile URLs are /@username. Old /u/<id> links and any profile
 * reached through a kept alias get a real 308 here, before rendering, so a
 * shared link never lands on a duplicate page.
 */
async function profileRedirect(request: NextRequest) {
  const handlePath = request.nextUrl.pathname.match(PROFILE_HANDLE_PATH);
  const legacyPath = handlePath
    ? null
    : request.nextUrl.pathname.match(LEGACY_PROFILE_PATH);
  if (!handlePath && !legacyPath) return null;

  let raw = handlePath?.[1] ?? legacyPath?.[1] ?? "";
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  const typed = raw.trim().replace(/^@+/, "");
  const name = typed.toLowerCase();
  if (!name) return null;

  const admin = supabaseAdmin();

  if (UUID_PROFILE.test(name)) {
    const { data, error } = await admin
      .from("profiles")
      .select("username")
      .eq("id", name)
      .maybeSingle();
    if (error) return null;
    if (!data?.username) return null;
    return canonicalProfileRedirect(request, data.username as string);
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("username")
    .eq("username", name)
    .maybeSingle();
  if (profileError) return null;
  if (profile?.username) {
    const canonical = (profile.username as string).toLowerCase();
    // Old /u/<name> links and any non-lowercase handle move to the canonical URL.
    if (legacyPath || canonical !== name || typed !== name) {
      return canonicalProfileRedirect(request, canonical);
    }
    return null;
  }

  // The name may belong to an earlier username that must keep working.
  const { data: alias } = await admin
    .from("username_aliases")
    .select("profiles(username)")
    .eq("username", name)
    .maybeSingle();
  const joined = (alias as { profiles?: unknown } | null)?.profiles;
  const aliasName = Array.isArray(joined)
    ? (joined[0] as { username?: string } | undefined)?.username
    : (joined as { username?: string } | null | undefined)?.username;
  if (aliasName) return canonicalProfileRedirect(request, aliasName);

  // Unknown handle: let the router answer 404 instead of a soft 200 page.
  if (handlePath) {
    return NextResponse.rewrite(new URL("/apps/404/not-found", request.url));
  }
  return null;
}

function withCookies(response: NextResponse, cookies: CookieToSet[]) {
  cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const legacyRedirect = legacyAuthRedirect(request);
  if (legacyRedirect) return legacyRedirect;

  const uuidRedirect = await appUuidRedirect(request);
  if (uuidRedirect) return uuidRedirect;

  const missingApp = await appMissing(request);
  if (missingApp) return missingApp;

  const profile = await profileRedirect(request);
  if (profile) return profile;

  // Keep existing /subscription links working after the route rename.
  if (path === "/subscription") {
    const url = request.nextUrl.clone();
    url.pathname = "/plans";
    url.searchParams.set("redirected", "1");
    return NextResponse.redirect(url, 308);
  }

  const protectedRoute = path === "/groups" || isProtected(path);

  // Never trust identity headers supplied by the client. Only this proxy may
  // set them, after Supabase has verified the session.
  request.headers.delete(INTERNAL_USER_ID);
  request.headers.delete(INTERNAL_USER_EMAIL);
  request.headers.delete(INTERNAL_AUTH_CHECKED);
  request.headers.delete("x-ds-pathname");
  request.headers.set("x-ds-pathname", path);

  // Anonymous traffic is the majority of public pages. Skip the Auth request
  // entirely when there is no session cookie to verify. Mark the request as
  // checked so getUser() does not fall back to a redundant Auth call.
  if (!hasAuthCookie(request)) {
    if (protectedRoute) return signInRedirect(request);
    const recovery = recoveryRedirect(request);
    if (recovery) return recovery;
    request.headers.set(INTERNAL_AUTH_CHECKED, "1");
    return NextResponse.next({ request: { headers: request.headers } });
  }

  const cookiesToSet: CookieToSet[] = [];
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: supabaseFetch },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (pairs: CookieToSet[]) => {
          cookiesToSet.push(...pairs);
          pairs.forEach(({ name, value }) => request.cookies.set(name, value));
        },
      },
    }
  );

  // Asymmetric (ES256) access tokens are verified locally against the cached
  // JWKS via getClaims(), avoiding an Auth round trip on every navigation and
  // server action. Fall back to getUser() if the token cannot be verified.
  let userId: string | null = null;
  let userEmail: string | null = null;
  try {
    const { data: claimsData } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    if (claims && typeof claims.sub === "string" && claims.sub) {
      userId = claims.sub;
      userEmail = typeof claims.email === "string" ? claims.email : null;
    }
  } catch {
    // Fall through to the network check below.
  }
  if (!userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      userId = user.id;
      userEmail = user.email ?? null;
    }
  }

  if (!userId) {
    request.headers.set(INTERNAL_AUTH_CHECKED, "1");
    if (protectedRoute) return withCookies(signInRedirect(request), cookiesToSet);
    const recovery = recoveryRedirect(request);
    if (recovery) return withCookies(recovery, cookiesToSet);
    return withCookies(
      NextResponse.next({ request: { headers: request.headers } }),
      cookiesToSet
    );
  }

  request.headers.set(INTERNAL_AUTH_CHECKED, "1");
  request.headers.set(INTERNAL_USER_ID, userId);
  if (userEmail) request.headers.set(INTERNAL_USER_EMAIL, userEmail);

  if (protectedRoute) {
    const ageRedirect = await ageGateRedirect(request, userId, cookiesToSet);
    if (ageRedirect) return ageRedirect;
  }

  return withCookies(
    NextResponse.next({ request: { headers: request.headers } }),
    cookiesToSet
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
