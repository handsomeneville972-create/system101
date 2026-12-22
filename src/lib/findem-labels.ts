/**
 * Shared wording for the Find'em surfaces, so the list page and the interest
 * page never disagree. Counts always carry a label; a naked number is never
 * shown.
 */

export function groupCountLabel(count: number): string {
  return count === 1 ? "1 group" : `${count} groups`;
}

export function memberCountLabel(count: number): string {
  return count === 1 ? "1 member" : `${count} members`;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function isThisWeek(iso: string | null, now = Date.now()): boolean {
  if (!iso) return false;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return false;
  return now - time <= WEEK_MS;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Real activity from the newest group or member join, never a guess. "Active
 * this week" only when something actually happened in the last seven days.
 */
export function activityLabel(iso: string | null, now = Date.now()): string | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;
  if (isThisWeek(iso, now)) return "Active this week";
  return `Last active ${shortDate(iso)}`;
}

/** Status line for an interest, used on cards and on the hero. */
export function interestStatus(
  groupCount: number,
  lastActivityAt: string | null,
  now = Date.now()
): string {
  if (groupCount === 0) return "No groups yet";
  const activity = activityLabel(lastActivityAt, now);
  return activity ? `${groupCountLabel(groupCount)} · ${activity}` : groupCountLabel(groupCount);
}

/** Label for a group card's activity line. */
export function groupActivityLabel(iso: string | null, now = Date.now()): string | null {
  return activityLabel(iso, now);
}
