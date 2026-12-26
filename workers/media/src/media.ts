export type MediaEnv = {
  SUPABASE_ORIGIN: string;
  ALLOWED_BUCKETS: string;
  CACHE_VERSION?: string;
  ORIGIN_TIMEOUT_MS?: string;
  ALLOW_HTTP_ORIGIN?: string;
};

/**
 * Defense-in-depth allowlist. Even if the deployment variable is edited, the
 * Worker can never proxy private buckets (chat, ebook-files, course-files).
 */
export const PUBLIC_IMAGE_BUCKETS = [
  "avatars",
  "post-media",
  "app-icons",
  "app-screenshots",
  "ebook-covers",
] as const;

export type PublicImageBucket = (typeof PUBLIC_IMAGE_BUCKETS)[number];

const PUBLIC_BUCKET_SET = new Set<string>(PUBLIC_IMAGE_BUCKETS);
const TRACKING_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "igshid",
  "mc_cid",
  "mc_eid",
  "ref",
]);
const TRANSFORM_KEYS = new Set([
  "width",
  "height",
  "quality",
  "resize",
  "format",
  "gravity",
]);
const VERSION_KEYS = new Set(["v", "version"]);
const SEGMENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)$/i;
const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const ALLOWED_FORMATS = new Set(["origin", "avif", "webp", "jpeg", "jpg", "png"]);
const ALLOWED_RESIZE = new Set(["cover", "contain", "fill"]);
const ALLOWED_GRAVITY = new Set([
  "center",
  "north",
  "south",
  "east",
  "west",
  "northeast",
  "northwest",
  "southeast",
  "southwest",
  "auto",
]);
const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const DIAGNOSTIC_HEADERS = [
  "X-Media-Cache-Status",
  "X-Media-Origin",
  "X-Media-Origin-Status",
  "X-Media-Bucket",
  "X-Media-Versioned",
  "X-Media-Transform",
  "Content-Type",
  "Content-Length",
  "Cache-Control",
  "ETag",
  "Last-Modified",
];

export type ParsedMediaRequest = {
  method: "GET" | "HEAD";
  bucket: PublicImageBucket;
  objectPath: string;
  encodedObjectPath: string;
  transformQuery: string;
  versionQuery: string;
  transformKeys: string[];
  canonicalMediaPath: string;
  cacheKeyUrl: string;
  originUrl: string;
  cacheControl: string;
  versioned: boolean;
  transformed: boolean;
};

export type ParseError = {
  error: true;
  status: number;
  code: string;
  message: string;
  headers?: Record<string, string>;
};

export type ParseResult = ParsedMediaRequest | ParseError;

export function isParseError(value: ParseResult): value is ParseError {
  return "error" in value;
}

function parseOrigin(env: MediaEnv): URL | null {
  const raw = (env.SUPABASE_ORIGIN || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.pathname !== "/" || url.search || url.hash) return null;
    const allowHttp = env.ALLOW_HTTP_ORIGIN === "1";
    if (url.protocol !== "https:" && !(allowHttp && url.protocol === "http:")) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function configuredBuckets(env: MediaEnv): Set<string> {
  const configured = new Set(
    (env.ALLOWED_BUCKETS || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
  const allowed = new Set<string>();
  for (const bucket of PUBLIC_IMAGE_BUCKETS) {
    if (configured.has(bucket) && PUBLIC_BUCKET_SET.has(bucket)) {
      allowed.add(bucket);
    }
  }
  return allowed;
}

function validateTransformValue(key: string, value: string): boolean {
  if (key === "width" || key === "height") {
    if (!/^\d{1,4}$/.test(value)) return false;
    const num = Number(value);
    return num >= 1 && num <= 5000;
  }
  if (key === "quality") {
    if (!/^\d{1,3}$/.test(value)) return false;
    const num = Number(value);
    return num >= 20 && num <= 100;
  }
  if (key === "resize") return ALLOWED_RESIZE.has(value);
  if (key === "format") return ALLOWED_FORMATS.has(value);
  if (key === "gravity") return ALLOWED_GRAVITY.has(value);
  return false;
}

function parseQuery(
  url: URL,
): { ok: true; transform: [string, string][]; version: [string, string][]; tracking: string[] } | ParseError {
  const seen = new Set<string>();
  const transform: [string, string][] = [];
  const version: [string, string][] = [];
  const tracking: string[] = [];
  for (const [rawKey, value] of url.searchParams) {
    const key = rawKey.toLowerCase();
    if (seen.has(key)) {
      return {
        error: true,
        status: 400,
        code: "duplicate_query",
        message: "Duplicate query parameter.",
      };
    }
    seen.add(key);
    if (TRACKING_KEYS.has(key)) {
      tracking.push(key);
      continue;
    }
    if (TRANSFORM_KEYS.has(key)) {
      if (!validateTransformValue(key, value)) {
        return {
          error: true,
          status: 400,
          code: "invalid_transform",
          message: "Invalid image transformation parameter.",
        };
      }
      transform.push([key, value]);
      continue;
    }
    if (VERSION_KEYS.has(key)) {
      if (!/^[A-Za-z0-9._-]{1,64}$/.test(value)) {
        return {
          error: true,
          status: 400,
          code: "invalid_version",
          message: "Invalid media version parameter.",
        };
      }
      version.push([key, value]);
      continue;
    }
    return {
      error: true,
      status: 400,
      code: "unknown_query",
      message: "Unsupported query parameter.",
    };
  }
  transform.sort(([a], [b]) => a.localeCompare(b));
  version.sort(([a], [b]) => a.localeCompare(b));
  return { ok: true, transform, version, tracking };
}

function cacheControlFor(versioned: boolean): string {
  if (versioned) {
    // Unique UUID-named uploads: immutable at the edge and in browsers.
    return "public, max-age=31536000, s-maxage=31536000, immutable";
  }
  // Same-path replaceable assets: shorter freshness to avoid stale images.
  return "public, max-age=300, s-maxage=3600";
}

/**
 * Validate an incoming media request and produce fixed origin + canonical cache
 * URLs. Never reads an origin from the request.
 */
export function parseMediaRequest(request: Request, env: MediaEnv): ParseResult {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    return {
      error: true,
      status: 405,
      code: "method_not_allowed",
      message: "Method not allowed.",
      headers: { Allow: "GET, HEAD" },
    };
  }

  const origin = parseOrigin(env);
  if (!origin) {
    return {
      error: true,
      status: 503,
      code: "origin_not_configured",
      message: "Media origin is not configured.",
    };
  }

  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return { error: true, status: 400, code: "bad_url", message: "Invalid request URL." };
  }

  const rawPath = url.pathname;
  if (
    rawPath.length > 1024 ||
    rawPath.includes("//") ||
    /%2f|%5c|%2e%2e|%00/i.test(rawPath)
  ) {
    return {
      error: true,
      status: 400,
      code: "malformed_path",
      message: "Malformed media path.",
    };
  }

  const rawSegments = rawPath.split("/").filter((segment, index) => !(index === 0 && segment === ""));
  // bucket + at least two object segments (owner folder + image file).
  if (rawSegments.length < 3 || rawSegments.length > 9) {
    return {
      error: true,
      status: 400,
      code: "malformed_path",
      message: "Malformed media path.",
    };
  }

  const decodedSegments: string[] = [];
  for (const raw of rawSegments) {
    if (!raw) {
      return { error: true, status: 400, code: "malformed_path", message: "Malformed media path." };
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      return { error: true, status: 400, code: "malformed_path", message: "Malformed media path." };
    }
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.startsWith(".") ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      decoded.includes("\0") ||
      /[\u0000-\u001f\u007f]/.test(decoded) ||
      !SEGMENT_RE.test(decoded)
    ) {
      return { error: true, status: 400, code: "malformed_path", message: "Malformed media path." };
    }
    decodedSegments.push(decoded);
  }

  const bucket = decodedSegments[0];
  if (!PUBLIC_BUCKET_SET.has(bucket)) {
    return {
      error: true,
      status: 403,
      code: "bucket_not_allowed",
      message: "Bucket is not public media.",
    };
  }
  const allowedBuckets = configuredBuckets(env);
  if (!allowedBuckets.has(bucket)) {
    return {
      error: true,
      status: 403,
      code: "bucket_not_configured",
      message: "Bucket is not enabled for media delivery.",
    };
  }

  const objectSegments = decodedSegments.slice(1);
  const last = objectSegments[objectSegments.length - 1];
  if (!last || !IMAGE_EXT_RE.test(last)) {
    return {
      error: true,
      status: 400,
      code: "not_image_path",
      message: "Only image objects are delivered through the media host.",
    };
  }

  const query = parseQuery(url);
  if ("error" in query) return query;

  const encodedObjectPath = objectSegments.map(encodeURIComponent).join("/");
  const canonicalMediaPath = `${encodeURIComponent(bucket)}/${encodedObjectPath}`;
  const objectPath = objectSegments.join("/");
  const versioned = UUID_RE.test(last);
  const transformed = query.transform.length > 0;
  const transformQuery = new URLSearchParams(query.transform).toString();
  const versionQuery = new URLSearchParams(query.version).toString();
  const cacheVersion = (env.CACHE_VERSION || "1").trim() || "1";

  const originPath = transformed
    ? `/storage/v1/render/image/public/${canonicalMediaPath}`
    : `/storage/v1/object/public/${canonicalMediaPath}`;
  const originUrl = new URL(originPath, origin.origin);
  if (transformQuery) originUrl.search = transformQuery;

  const cacheUrl = new URL(`https://${url.host}/${canonicalMediaPath}`);
  const params = (
    [
      ...query.transform,
      ...query.version,
      ["__media_v", cacheVersion],
    ] as [string, string][]
  ).sort(([a], [b]) => a.localeCompare(b));
  cacheUrl.search = new URLSearchParams(params).toString();

  return {
    method,
    bucket: bucket as PublicImageBucket,
    objectPath,
    encodedObjectPath,
    transformQuery,
    versionQuery,
    transformKeys: query.transform.map(([key]) => key),
    canonicalMediaPath,
    cacheKeyUrl: cacheUrl.toString(),
    originUrl: originUrl.toString(),
    cacheControl: cacheControlFor(versioned),
    versioned,
    transformed,
  };
}

/**
 * Supabase's public object endpoint reports a missing object as HTTP 400 with
 * a JSON body carrying statusCode 404 / NoSuchKey. Classify that as not-found
 * without trusting arbitrary upstream error text.
 */
export function isOriginNotFoundBody(body: string): boolean {
  if (!body || body.length > 2048) return false;
  if (/"code"\s*:\s*"NoSuchKey"/i.test(body)) return true;
  if (/"error"\s*:\s*"not_found"/i.test(body)) return true;
  if (/"statusCode"\s*:\s*"?404"?/i.test(body)) return true;
  return /\bobject not found\b/i.test(body);
}

export function isAllowedImageContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  const base = contentType.split(";")[0].trim().toLowerCase();
  return ALLOWED_CONTENT_TYPES.has(base);
}

export function originTimeoutMs(env: MediaEnv): number {
  const parsed = Number(env.ORIGIN_TIMEOUT_MS);
  if (!Number.isFinite(parsed)) return 10000;
  return Math.max(1000, Math.min(30000, Math.round(parsed)));
}

export function diagnosticHeaders(input: {
  cacheStatus: "HIT" | "MISS" | "BYPASS" | "STALE";
  origin: "supabase" | "edge-cache" | "none";
  originStatus?: number | string | null;
  bucket?: string | null;
  versioned?: boolean;
  transformed?: boolean;
  cacheControl?: string | null;
}): Headers {
  const headers = new Headers();
  headers.set("X-Media-Cache-Status", input.cacheStatus);
  headers.set("X-Media-Origin", input.origin);
  if (input.originStatus !== undefined && input.originStatus !== null) {
    headers.set("X-Media-Origin-Status", String(input.originStatus));
  }
  if (input.bucket) headers.set("X-Media-Bucket", input.bucket);
  if (input.versioned !== undefined) {
    headers.set("X-Media-Versioned", input.versioned ? "yes" : "no");
  }
  if (input.transformed !== undefined) {
    headers.set("X-Media-Transform", input.transformed ? "yes" : "no");
  }
  if (input.cacheControl) headers.set("Cache-Control", input.cacheControl);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Expose-Headers", DIAGNOSTIC_HEADERS.join(", "));
  headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  headers.set("X-Content-Type-Options", "nosniff");
  return headers;
}

export function errorResponse(
  status: number,
  message: string,
  context: {
    code?: string;
    cacheStatus?: "HIT" | "MISS" | "BYPASS" | "STALE";
    origin?: "supabase" | "edge-cache" | "none";
    originStatus?: number | string | null;
    bucket?: string | null;
    extraHeaders?: Record<string, string>;
  } = {},
): Response {
  const headers = diagnosticHeaders({
    cacheStatus: context.cacheStatus ?? "BYPASS",
    origin: context.origin ?? "none",
    originStatus: context.originStatus ?? null,
    bucket: context.bucket ?? null,
    cacheControl: "no-store",
  });
  headers.set("Content-Type", "application/json; charset=utf-8");
  for (const [key, value] of Object.entries(context.extraHeaders ?? {})) {
    headers.set(key, value);
  }
  return new Response(
    JSON.stringify({ error: message, ...(context.code ? { code: context.code } : {}) }),
    { status, headers },
  );
}

/**
 * Copy only an allowlisted set of image metadata headers. Origin Set-Cookie
 * and origin CORS/storage headers are intentionally dropped.
 */
export function copyMediaResponseHeaders(
  upstream: Headers,
  parsed: ParsedMediaRequest,
  cacheStatus: "HIT" | "MISS" | "BYPASS",
  origin: "supabase" | "edge-cache",
  originStatus: number,
): Headers {
  const headers = diagnosticHeaders({
    cacheStatus,
    origin,
    originStatus,
    bucket: parsed.bucket,
    versioned: parsed.versioned,
    transformed: parsed.transformed,
    cacheControl: parsed.cacheControl,
  });
  const contentType = upstream.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const contentLength = upstream.get("content-length");
  if (contentLength) headers.set("Content-Length", contentLength);
  const etag = upstream.get("etag");
  if (etag) headers.set("ETag", etag);
  const lastModified = upstream.get("last-modified");
  if (lastModified) headers.set("Last-Modified", lastModified);
  const acceptRanges = upstream.get("accept-ranges");
  if (acceptRanges) headers.set("Accept-Ranges", acceptRanges);
  const contentDisposition = upstream.get("content-disposition");
  if (contentDisposition) headers.set("Content-Disposition", contentDisposition);
  return headers;
}
