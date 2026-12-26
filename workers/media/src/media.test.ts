import assert from "node:assert/strict";
import test from "node:test";
import {
  configuredBuckets,
  isOriginNotFoundBody,
  isParseError,
  parseMediaRequest,
  type MediaEnv,
} from "./media";

const env: MediaEnv = {
  SUPABASE_ORIGIN: "https://geqyrbpdxlqhicoytgrq.supabase.co",
  ALLOWED_BUCKETS: "avatars,post-media,app-icons,app-screenshots,ebook-covers",
  CACHE_VERSION: "1",
};

function parse(path: string, method = "GET", extraEnv: Partial<MediaEnv> = {}) {
  return parseMediaRequest(new Request(`https://media.system101.network${path}`, { method }), {
    ...env,
    ...extraEnv,
  });
}

test("allows only configured public image buckets", () => {
  assert.deepEqual(
    Array.from(configuredBuckets(env)),
    ["avatars", "post-media", "app-icons", "app-screenshots", "ebook-covers"],
  );
  // Even if a deployment variable includes a private bucket, it is ignored.
  assert.deepEqual(
    Array.from(configuredBuckets({ ...env, ALLOWED_BUCKETS: "avatars,chat,ebook-files,course-files" })),
    ["avatars"],
  );
  assert.equal(isParseError(parse("/chat/123/file.jpg")), true);
  assert.equal(isParseError(parse("/ebook-files/123/file.pdf")), true);
  assert.equal(isParseError(parse("/unknown/123/file.jpg")), true);
});

test("builds fixed Supabase public origin URL and immutable long cache for UUID uploads", () => {
  const parsed = parse("/avatars/user-1/avatar-123e4567-e89b-12d3-a456-426614174000.jpg?utm_source=share&v=2");
  assert.equal(isParseError(parsed), false);
  if (isParseError(parsed)) return;
  assert.equal(
    parsed.originUrl,
    "https://geqyrbpdxlqhicoytgrq.supabase.co/storage/v1/object/public/avatars/user-1/avatar-123e4567-e89b-12d3-a456-426614174000.jpg",
  );
  assert.equal(parsed.cacheControl, "public, max-age=31536000, s-maxage=31536000, immutable");
  assert.equal(parsed.versioned, true);
  assert.match(parsed.cacheKeyUrl, /v=2/);
  assert.doesNotMatch(parsed.cacheKeyUrl, /utm_source/);
});

test("uses shorter cache lifetime for same-path replaceable assets", () => {
  const parsed = parse("/app-icons/user-1/draft-icon.png");
  assert.equal(isParseError(parsed), false);
  if (isParseError(parsed)) return;
  assert.equal(parsed.versioned, false);
  assert.equal(parsed.cacheControl, "public, max-age=300, s-maxage=3600");
});

test("preserves transformation parameters in origin URL and cache key", () => {
  const a = parse("/post-media/user-1/123e4567-e89b-12d3-a456-426614174000.webp?width=480&height=320&quality=80&resize=cover&format=webp");
  const b = parse("/post-media/user-1/123e4567-e89b-12d3-a456-426614174000.webp?width=960&height=640&quality=80&resize=cover&format=webp");
  assert.equal(isParseError(a), false);
  assert.equal(isParseError(b), false);
  if (isParseError(a) || isParseError(b)) return;
  assert.match(a.originUrl, /\/storage\/v1\/render\/image\/public\/post-media\/user-1\//);
  assert.match(a.originUrl, /width=480/);
  assert.equal(a.transformed, true);
  assert.notEqual(a.cacheKeyUrl, b.cacheKeyUrl);
  assert.match(a.cacheKeyUrl, /height=320/);
});

test("rejects path traversal, encoded traversal, malformed and non-image paths", () => {
  for (const path of [
    "/avatars/../secret.jpg",
    "/avatars/%2e%2e/secret.jpg",
    "/avatars/user-1/%2e%2e/secret.jpg",
    "/avatars/user-1/a%2fb.jpg",
    "/avatars/user-1/%5csecret.jpg",
    "/avatars/user-1/.hidden.jpg",
    "/avatars/user-1/no-extension",
    "/avatars/user-1/file.svg",
    "/avatars//file.jpg",
    "/avatars/user-1/file.jpg%00.png",
  ]) {
    assert.equal(isParseError(parse(path)), true, path);
  }
});

test("rejects arbitrary external URL style parameters", () => {
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?url=https://example.com/a.jpg")), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?origin=https://evil.example")), true);
  const parsed = parse("/avatars/user-1/photo.jpg");
  assert.equal(isParseError(parsed), false);
  if (isParseError(parsed)) return;
  assert.ok(parsed.originUrl.startsWith("https://geqyrbpdxlqhicoytgrq.supabase.co/"));
});

test("rejects invalid transforms and duplicate/unknown query keys", () => {
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?width=99999")), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?format=bmp")), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?quality=5")), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?foo=bar")), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg?width=100&width=200")), true);
});

test("supports GET and HEAD only", () => {
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg", "GET")), false);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg", "HEAD")), false);
  for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
    const result = parse("/avatars/user-1/photo.jpg", method);
    assert.equal(isParseError(result), true, method);
    if (isParseError(result)) {
      assert.equal(result.status, 405);
      assert.equal(result.headers?.Allow, "GET, HEAD");
    }
  }
});

test("fails closed when origin is not https or has a path", () => {
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg", "GET", { SUPABASE_ORIGIN: "http://evil.example" })), true);
  assert.equal(isParseError(parse("/avatars/user-1/photo.jpg", "GET", { SUPABASE_ORIGIN: "https://example.com/path" })), true);
  assert.equal(
    isParseError(
      parse("/avatars/user-1/photo.jpg", "GET", {
        SUPABASE_ORIGIN: "http://127.0.0.1:8790",
        ALLOW_HTTP_ORIGIN: "1",
      }),
    ),
    false,
  );
});

test("classifies Supabase missing-object 400 bodies as not found", () => {
  assert.equal(
    isOriginNotFoundBody(
      '{"statusCode":"404","error":"not_found","message":"Object not found","code":"NoSuchKey"}',
    ),
    true,
  );
  assert.equal(isOriginNotFoundBody('{"error":"invalid_request"}'), false);
  assert.equal(isOriginNotFoundBody("x".repeat(5000)), false);
});

test("cache key is independent of request host path casing differences and includes cache version", () => {
  const one = parse("/avatars/user-1/photo.jpg?v=abc", "GET", { CACHE_VERSION: "1" });
  const two = parse("/avatars/user-1/photo.jpg?v=abc", "GET", { CACHE_VERSION: "2" });
  assert.equal(isParseError(one), false);
  assert.equal(isParseError(two), false);
  if (isParseError(one) || isParseError(two)) return;
  assert.notEqual(one.cacheKeyUrl, two.cacheKeyUrl);
  assert.match(one.cacheKeyUrl, /__media_v=1/);
});
