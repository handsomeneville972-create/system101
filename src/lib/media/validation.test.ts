import assert from "node:assert/strict";
import test from "node:test";
import {
  detectImage,
  detectVideo,
  validateImageInput,
  validateVideoInput,
  MediaValidationError,
} from "./validation.ts";
test("detectImage identifies JPEG, PNG, WebP, GIF, AVIF, HEIC by signature", () => {
  const jpg = detectImage(new Uint8Array([0xff, 0xd8, 0xff]));
  assert.equal(jpg?.mime, "image/jpeg");
  assert.equal(jpg?.ext, "jpg");

  const png = detectImage(
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
  assert.equal(png?.mime, "image/png");
  assert.equal(png?.ext, "png");

  const webp = detectImage(
    new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
  );
  assert.equal(webp?.mime, "image/webp");

  const gif = detectImage(new Uint8Array([0x47, 0x49, 0x46, 0x38]));
  assert.equal(gif?.mime, "image/gif");

  const avif = detectImage(
    new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66,
    ])
  );
  assert.equal(avif?.mime, "image/avif");

  const heic = detectImage(
    new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63,
    ])
  );
  assert.equal(heic?.mime, "image/heic");

  assert.equal(detectImage(new Uint8Array([0x00, 0x00, 0x00])), null);
});

test("detectVideo identifies MP4 and MOV by signature", () => {
  const mp4 = detectVideo(
    new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70])
  );
  assert.equal(mp4?.mime, "video/mp4");

  const mov = detectVideo(
    new Uint8Array([
      0x00, 0x00, 0x00, 0x14, 0x66, 0x74, 0x79, 0x70, 0x71, 0x74, 0x20, 0x20,
    ])
  );
  assert.equal(mov?.mime, "video/quicktime");

  assert.equal(detectVideo(new Uint8Array([0x00, 0x00])), null);
});

test("validateImageInput rejects empty and oversized files", async () => {
  const head = new Uint8Array([0xff, 0xd8, 0xff]);
  await assert.rejects(
    validateImageInput({
      file: new File([], "x.jpg", { type: "image/jpeg" }),
      kind: "avatar",
      headBytes: head,
      size: 0,
    }),
    MediaValidationError
  );

  await assert.rejects(
    validateImageInput({
      file: new File([new ArrayBuffer(3 * 1024 * 1024)], "x.jpg", {
        type: "image/jpeg",
      }),
      kind: "avatar",
      headBytes: head,
      size: 3 * 1024 * 1024,
    }),
    MediaValidationError
  );
});

test("validateImageInput rejects unsupported format", async () => {
  await assert.rejects(
    validateImageInput({
      file: new File([], "x.bmp", { type: "image/bmp" }),
      kind: "feed",
      headBytes: new Uint8Array([0x42, 0x4d]),
      size: 100,
    }),
    MediaValidationError
  );
});

test("validateVideoInput rejects non-video", async () => {
  await assert.rejects(
    validateVideoInput({
      file: new File([], "x.jpg", { type: "image/jpeg" }),
      kind: "feed",
      headBytes: new Uint8Array([0xff, 0xd8, 0xff]),
      size: 100,
    }),
    MediaValidationError
  );
});
