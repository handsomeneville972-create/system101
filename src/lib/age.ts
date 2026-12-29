/** Minimum account age and date-of-birth validation (client-safe). */

export const MINIMUM_ACCOUNT_AGE = 13;

export type AgeVerificationResult =
  | { ok: true; birthDate: string; age: number }
  | { ok: false; error: string };

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseBirthDate(value: string): Date | null {
  const match = ISO_DATE_RE.exec(String(value ?? "").trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function ageOnDate(birthDate: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

export function verifyMinimumAge(
  value: string,
  options: { minimumAge?: number; now?: Date } = {},
): AgeVerificationResult {
  const minimumAge = options.minimumAge ?? MINIMUM_ACCOUNT_AGE;
  const now = options.now ?? new Date();
  const birthDate = parseBirthDate(value);
  if (!birthDate) {
    return { ok: false, error: "Enter a valid date of birth." };
  }
  if (birthDate.getTime() > now.getTime()) {
    return { ok: false, error: "Enter a valid date of birth." };
  }
  const age = ageOnDate(birthDate, now);
  if (age < minimumAge) {
    return {
      ok: false,
      error: `You must be at least ${minimumAge} years old to use De'System.`,
    };
  }
  if (age > 120) {
    return { ok: false, error: "Enter a valid date of birth." };
  }
  const normalized = `${birthDate.getUTCFullYear()}-${String(
    birthDate.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(birthDate.getUTCDate()).padStart(2, "0")}`;
  return { ok: true, birthDate: normalized, age };
}
