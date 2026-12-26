import "server-only";

import { cookies } from "next/headers";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { cachedSignedUrls } from "@/lib/media-signing";
import type { AccountOption } from "@/lib/account-types";

export type SavedAccountRecord = {
  userId: string;
  email: string | null;
  name: string;
  handle: string;
  avatarPath: string | null;
  refreshToken: string;
};

const COOKIE_NAME = "ds_accounts";
const MAX_SAVED_ACCOUNTS = 5;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function secretKey() {
  const source =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "desystem-account-switcher";
  return createHash("sha256").update(source).digest();
}

function encrypt(records: SavedAccountRecord[]): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const payload = Buffer.from(JSON.stringify(records), "utf8");
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decrypt(value: string): SavedAccountRecord[] {
  try {
    const raw = Buffer.from(value, "base64url");
    if (raw.length < 29) return [];
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", secretKey(), iv);
    decipher.setAuthTag(tag);
    const payload = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(payload) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedAccountRecord =>
        !!entry &&
        typeof entry === "object" &&
        typeof (entry as SavedAccountRecord).userId === "string" &&
        typeof (entry as SavedAccountRecord).refreshToken === "string",
    );
  } catch {
    return [];
  }
}

export async function readSavedAccountRecords(): Promise<SavedAccountRecord[]> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return [];
  return decrypt(raw).slice(0, MAX_SAVED_ACCOUNTS);
}

export async function writeSavedAccountRecords(records: SavedAccountRecord[]) {
  const store = await cookies();
  const capped = records.slice(0, MAX_SAVED_ACCOUNTS);
  if (capped.length === 0) {
    store.set(COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return;
  }
  store.set(COOKIE_NAME, encrypt(capped), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function clearSavedAccountRecords() {
  await writeSavedAccountRecords([]);
}

/**
 * Remove only the active Supabase session cookie without revoking its refresh
 * token on the Auth server. Used when parking an account to add/switch, so the
 * saved session stays usable later.
 */
export async function clearActiveAuthCookies() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (/^sb-.*-auth-token(?:\.\d+)?$/.test(name)) {
      store.set(name, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
      });
    }
  }
}

export async function upsertSavedAccount(record: SavedAccountRecord) {
  const records = await readSavedAccountRecords();
  const filtered = records.filter((entry) => entry.userId !== record.userId);
  await writeSavedAccountRecords([record, ...filtered]);
}

export async function removeSavedAccount(userId: string) {
  const records = await readSavedAccountRecords();
  await writeSavedAccountRecords(records.filter((entry) => entry.userId !== userId));
}

export async function rememberAccountFromSession(input: {
  userId: string;
  email: string | null;
  refreshToken: string;
  metadata?: Record<string, unknown> | null;
}) {
  if (!input.userId || !input.refreshToken) return;
  const admin = supabaseAdmin();
  const { data: profile } = await admin
    .from("profiles")
    .select("display_name,username,avatar_url")
    .eq("id", input.userId)
    .maybeSingle();
  const meta = input.metadata ?? {};
  const email = input.email;
  const username = (profile?.username as string | null) || null;
  const name =
    (profile?.display_name as string | null)?.trim() ||
    (typeof meta.display_name === "string" ? meta.display_name.trim() : "") ||
    (typeof meta.full_name === "string" ? meta.full_name.trim() : "") ||
    username ||
    email?.split("@")[0] ||
    "Member";
  const handle = username ? `@${username}` : `@${(email?.split("@")[0] ?? "member").toLowerCase()}`;
  const avatarPath =
    (profile?.avatar_url as string | null) ||
    (typeof meta.avatar_url === "string" ? meta.avatar_url : null) ||
    (typeof meta.picture === "string" ? meta.picture : null);
  await upsertSavedAccount({
    userId: input.userId,
    email,
    name,
    handle,
    avatarPath,
    refreshToken: input.refreshToken,
  });
}

/** Saved account options for UI; the current account is marked when present. */
export async function listSavedAccountOptions(currentUserId?: string): Promise<AccountOption[]> {
  const records = await readSavedAccountRecords();
  const options = records.map((record) => ({
    userId: record.userId,
    name: record.name,
    handle: record.handle,
    email: record.email,
    avatarPath: record.avatarPath,
    isCurrent: record.userId === currentUserId,
  }));
  if (currentUserId && !options.some((entry) => entry.isCurrent)) {
    const admin = supabaseAdmin();
    const { data: profile } = await admin
      .from("profiles")
      .select("display_name,username,avatar_url")
      .eq("id", currentUserId)
      .maybeSingle();
    options.unshift({
      userId: currentUserId,
      name: (profile?.display_name as string | null) ?? "Member",
      handle: profile?.username ? `@${profile.username}` : "@member",
      email: null,
      avatarPath: (profile?.avatar_url as string | null) ?? null,
      isCurrent: true,
    });
  }
  return options;
}

/** Account menu shape with signed avatar URLs for the current request. */
export async function listAccountMenuOptions(currentUserId: string) {
  const options = await listSavedAccountOptions(currentUserId);
  const paths = options
    .map((option) => option.avatarPath)
    .filter((path): path is string => !!path);
  const signed = paths.length ? await cachedSignedUrls("avatars", paths) : {};
  return options.map((option) => ({
    userId: option.userId,
    name: option.name,
    handle: option.handle,
    email: option.email,
    avatarUrl: option.avatarPath ? signed[option.avatarPath] ?? null : null,
    isCurrent: option.isCurrent,
  }));
}
