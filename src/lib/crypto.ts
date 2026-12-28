import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const VERSION = "v1";

function parseKey(raw: string | undefined, name: string): Buffer | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;
  try {
    if (/^[0-9a-fA-F]{64}$/.test(value)) return Buffer.from(value, "hex");
    const b64 = Buffer.from(value, "base64");
    if (b64.length === 32) return b64;
  } catch {
    // fall through
  }
  throw new Error(`${name} must be 32 bytes (64 hex chars or base64)`);
}

/** Required encryption key; never falls back to another secret. */
export function encryptionKey(): Buffer {
  const key = parseKey(process.env.DS_ENCRYPTION_KEY, "DS_ENCRYPTION_KEY");
  if (!key) {
    throw new Error(
      "DS_ENCRYPTION_KEY is required (32 bytes as 64 hex chars or base64). Generate one with: openssl rand -hex 32",
    );
  }
  return key;
}

function previousKey(): Buffer | null {
  return parseKey(
    process.env.DS_ENCRYPTION_KEY_PREVIOUS,
    "DS_ENCRYPTION_KEY_PREVIOUS",
  );
}

/** Fail-fast boot validation. */
export function assertEncryptionKey(): void {
  encryptionKey();
  previousKey();
}

/** AES-256-GCM field-level encryption. Output: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptSecret(payload: string): string {
  const parts = String(payload ?? "").split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error("Unsupported encrypted payload");
  }
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const encrypted = Buffer.from(parts[3], "base64url");
  const keys = [encryptionKey(), previousKey()].filter(
    (key): key is Buffer => Boolean(key),
  );
  for (const key of keys) {
    try {
      const decipher = createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]).toString("utf8");
    } catch {
      // try previous key during rotation
    }
  }
  throw new Error("Could not decrypt protected value");
}

/** Stable keyed fingerprint for dedupe and audit lookups (never reversible). */
export function keyedHash(value: string): string {
  return createHmac("sha256", encryptionKey()).update(value).digest("hex");
}

export function signValue(value: string): string {
  return createHmac("sha256", encryptionKey()).update(value).digest("base64url");
}

export function verifySignedValue(value: string, signature: string): boolean {
  const expected = Buffer.from(signValue(value));
  const received = Buffer.from(String(signature ?? ""));
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
