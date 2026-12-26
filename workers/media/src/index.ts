import {
  copyMediaResponseHeaders,
  errorResponse,
  isAllowedImageContentType,
  isOriginNotFoundBody,
  isParseError,
  originTimeoutMs,
  parseMediaRequest,
  type MediaEnv,
  type ParsedMediaRequest,
} from "./media";

export default {
  async fetch(request: Request, env: MediaEnv, ctx: ExecutionContext): Promise<Response> {
    const parsed = parseMediaRequest(request, env);
    if (isParseError(parsed)) {
      return errorResponse(parsed.status, parsed.message, {
        code: parsed.code,
        extraHeaders: parsed.headers,
      });
    }

    const cache = caches.default;
    // Cache key is always a GET key built from the validated bucket/path and
    // canonical transform/version query. Request headers and cookies never
    // enter the cache key.
    const cacheKey = new Request(parsed.cacheKeyUrl, { method: "GET" });

    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = copyMediaResponseHeaders(
        cached.headers,
        parsed,
        "HIT",
        "edge-cache",
        200,
      );
      return new Response(parsed.method === "HEAD" ? null : cached.body, {
        status: 200,
        headers,
      });
    }

    if (parsed.method === "HEAD") {
      return fetchAndShape(parsed, env, null, "BYPASS");
    }

    return fetchAndShape(parsed, env, ctx, "MISS", cacheKey, cache);
  },
} satisfies ExportedHandler<MediaEnv>;

async function fetchAndShape(
  parsed: ParsedMediaRequest,
  env: MediaEnv,
  ctx: ExecutionContext | null,
  cacheStatus: "MISS" | "BYPASS",
  cacheKey?: Request,
  cache?: Cache,
): Promise<Response> {
  let upstream: Response;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), originTimeoutMs(env));
    try {
      upstream = await fetch(parsed.originUrl, {
        method: parsed.method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          "User-Agent": "DeSystemMediaWorker/1.0",
        },
      });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const aborted =
      error instanceof Error &&
      (error.name === "AbortError" || error.name === "TimeoutError");
    return errorResponse(
      aborted ? 504 : 502,
      aborted ? "Supabase origin timed out." : "Supabase origin is unavailable.",
      {
        code: aborted ? "origin_timeout" : "origin_unreachable",
        cacheStatus,
        origin: "supabase",
        originStatus: aborted ? "timeout" : "network_error",
        bucket: parsed.bucket,
      },
    );
  }

  const status = upstream.status;

  if (status === 400) {
    let missing = false;
    try {
      missing = isOriginNotFoundBody(await upstream.text());
    } catch {
      missing = false;
    }
    if (missing) {
      return errorResponse(404, "Image not found.", {
        code: "not_found",
        cacheStatus,
        origin: "supabase",
        originStatus: "404",
        bucket: parsed.bucket,
      });
    }
    return errorResponse(502, "Unexpected origin response.", {
      code: "origin_unexpected",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  if (status === 404) {
    return errorResponse(404, "Image not found.", {
      code: "not_found",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  if (status === 403) {
    return errorResponse(403, "Origin denied access.", {
      code: "origin_forbidden",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  if (status === 429) {
    const retryAfter = upstream.headers.get("retry-after");
    return errorResponse(429, "Origin rate limit reached.", {
      code: "origin_rate_limited",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
      extraHeaders: retryAfter ? { "Retry-After": retryAfter } : undefined,
    });
  }
  if (status >= 300 && status < 400) {
    return errorResponse(502, "Unexpected origin redirect.", {
      code: "origin_redirect",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  if (status >= 500) {
    return errorResponse(502, "Supabase origin error.", {
      code: "origin_error",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  if (status !== 200) {
    return errorResponse(502, "Unexpected origin response.", {
      code: "origin_unexpected",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }

  const contentType = upstream.headers.get("content-type");
  if (!isAllowedImageContentType(contentType)) {
    return errorResponse(502, "Origin did not return an image.", {
      code: "invalid_content_type",
      cacheStatus,
      origin: "supabase",
      originStatus: status,
      bucket: parsed.bucket,
    });
  }
  // Supabase's public object endpoint can attach a Cloudflare bot-management
  // cookie (__cf_bm). It carries no user session and is never forwarded:
  // copyMediaResponseHeaders uses an allowlist, so Set-Cookie is dropped and
  // only the validated public image bytes are cached.

  const headers = copyMediaResponseHeaders(
    upstream.headers,
    parsed,
    cacheStatus,
    "supabase",
    status,
  );

  // Only successful, validated image responses get Cache-Control / cache.put.
  const response = new Response(parsed.method === "HEAD" ? null : upstream.body, {
    status: 200,
    headers,
  });

  if (
    parsed.method === "GET" &&
    cacheStatus === "MISS" &&
    ctx &&
    cacheKey &&
    cache
  ) {
    ctx.waitUntil(
      cache
        .put(cacheKey, response.clone())
        .catch(() => {
          // A cache storage failure must not break delivery.
        }),
    );
  }

  return response;
}
