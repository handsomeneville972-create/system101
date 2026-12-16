import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseFetch } from "@/lib/supabase-fetch";

const PROTECTED = [
  "/home",
  "/messages",
  "/notifications",
  "/groups/new",
  "/onboarding",
  "/settings",
  "/admin",
  "/ebooku/upload",
  "/decourse/upload",
  "/dashboard",
  "/apps/publish",
];

const INTERNAL_USER_ID = "x-ds-user-id";
const INTERNAL_USER_EMAIL = "x-ds-user-email";
const INTERNAL_AUTH_CHECKED = "x-ds-auth-checked";

type CookieToSet = { name: string; value: string; options: CookieOptions };

function isProtected(path: string) {
  return PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));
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
 * Only published rows redirect: draft UUIDs stay owner-only on the detail page.
 */
async function appUuidRedirect(request: NextRequest) {
  const matched = request.nextUrl.pathname.match(UUID_APP_PATH);
  if (!matched) return null;

  const { data } = await supabaseAdmin()
    .from("apps")
    .select("slug")
    .eq("id", matched[1])
    .eq("status", "published")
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
 * Draft rows pass through on purpose: the page still hides them from everyone
 * but the owner, and owner previews use the draft slug.
 */
async function appMissing(request: NextRequest) {
  const matched = request.nextUrl.pathname.match(APP_DETAIL_PATH);
  if (!matched) return null;

  const slug = matched[1];
  if (APP_STATIC_SLUGS.has(slug)) return null;
  // UUID links get their own lookup above; drafts keep the page-level fallback.
  if (UUID_APP_PATH.test(request.nextUrl.pathname)) return null;

  const { data, error } = await supabaseAdmin()
    .from("apps")
    .select("id")
    .eq("slug", slug)
    .neq("status", "removed")
    .maybeSingle();

  // Never 404 a real listing because Supabase hiccuped; the page still guards it.
  if (error || data) return null;

  // The target matches no route, so the router answers with its prerendered
  // not-found page and a real 404 status. The URL bar keeps the listing URL.
  return NextResponse.rewrite(new URL("/apps/404/not-found", request.url));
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

  const protectedRoute = isProtected(path);

  // Never trust identity headers supplied by the client. Only this proxy may
  // set them, after Supabase has verified the session.
  request.headers.delete(INTERNAL_USER_ID);
  request.headers.delete(INTERNAL_USER_EMAIL);
  request.headers.delete(INTERNAL_AUTH_CHECKED);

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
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
  request.headers.set(INTERNAL_USER_ID, user.id);
  if (user.email) request.headers.set(INTERNAL_USER_EMAIL, user.email);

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
