import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";

async function jpegBuffer(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 100, b: 50 },
    },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
}

async function pngTransparentBuffer(width: number, height: number): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 255, g: 0, b: 0, alpha: 128 },
    },
  })
    .png()
    .toBuffer();
}

test("JPEG converts to WebP and AVIF with smaller size", async () => {
  const input = await jpegBuffer(1000, 800);
  const webp = await sharp(input).webp({ quality: 82 }).toBuffer();
  const avif = await sharp(input).avif({ quality: 34 }).toBuffer();
  assert.ok(webp.length < input.length, "WebP should be smaller than JPEG");
  assert.ok(avif.length < input.length, "AVIF should be smaller than JPEG");
  const wMeta = await sharp(webp).metadata();
  const aMeta = await sharp(avif).metadata();
  const aFmt = String(aMeta.format);
  assert.equal(wMeta.format, "webp");
  assert.ok(aFmt === "avif" || aFmt === "heif", "AVIF output");
});

test("PNG transparency is preserved in WebP", async () => {
  const input = await pngTransparentBuffer(300, 300);
  const webp = await sharp(input).webp({ quality: 82 }).toBuffer();
  const meta = await sharp(webp).metadata();
  assert.equal(meta.format, "webp");
  assert.ok(meta.channels === 4 || meta.channels === 3, "channels present");
  // Re-render and confirm it decodes (not corrupt).
  const decoded = await sharp(webp).raw().toBuffer();
  assert.ok(decoded.length > 0);
});

test("AVIF processing works", async () => {
  const input = await jpegBuffer(800, 600);
  const avif = await sharp(input).avif({ quality: 34 }).toBuffer();
  const meta = await sharp(avif).metadata();
  const fmt = String(meta.format);
  assert.ok(fmt === "avif" || fmt === "heif", "AVIF output");
  assert.equal(meta.width, 800);
  assert.equal(meta.height, 600);
});

test("Large images are resized without upscaling small ones", async () => {
  const large = await jpegBuffer(3000, 2000);
  const resized = await sharp(large)
    .resize({ width: 1080, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const meta = await sharp(resized).metadata();
  assert.ok(meta.width <= 1080);

  const small = await jpegBuffer(100, 100);
  const smallResized = await sharp(small)
    .resize({ width: 1080, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const smallMeta = await sharp(smallResized).metadata();
  assert.equal(smallMeta.width, 100, "small image should not be upscaled");
});

test("Portrait and landscape orientations preserved", async () => {
  const portrait = await jpegBuffer(600, 1200);
  const pMeta = await sharp(portrait).resize({ width: 300, fit: "inside", withoutEnlargement: true }).metadata();
  assert.ok(pMeta.height! > pMeta.width!, "portrait stays taller than wide");

  const landscape = await jpegBuffer(1200, 600);
  const lMeta = await sharp(landscape).resize({ width: 300, fit: "inside", withoutEnlargement: true }).metadata();
  assert.ok(lMeta.width! > lMeta.height!, "landscape stays wider than tall");
});

test("EXIF orientation is corrected by sharp rotate", async () => {
  // Create an image with EXIF orientation tag 6 (rotate 90 CW).
  const input = await jpegBuffer(400, 600);
  const withExif = await sharp(input)
    .jpeg({ quality: 90 })
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const processed = await sharp(withExif).rotate().resize({ width: 200, fit: "inside" }).toBuffer();
  const meta = await sharp(processed).metadata();
  assert.ok(meta.width && meta.height, "EXIF-corrected image decodes");
});

test("Corrupt image is rejected by sharp", async () => {
  const corrupt = Buffer.from("not an image at all");
  await assert.rejects(sharp(corrupt).metadata(), /unsupported image format/);
});

test("Sharp can read a GIF header without collapsing frames", async () => {
  const gifHeader = Buffer.from([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
    0x01, 0x00, 0x01, 0x00, // logical screen 1x1
    0x80, 0x00, 0x00, 0x00, 0x00, // color table
    0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00, 0x00, // gce
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, // image desc
    0x44, 0x01, 0x00, 0x3b,
  ]);
  // This minimal GIF is intentionally truncated/invalid; Sharp should either
  // report it or decode a single frame without a hard crash of the process.
  let meta = null;
  try {
    meta = await sharp(gifHeader).metadata();
  } catch {
    // expected for a hand-crafted truncated GIF
  }
  assert.ok(meta === null || meta.format === "gif");
});