export type GenderDisplay = "male" | "female" | "prefer_not_to_say";

export const GENDER_DISPLAY_DEFAULT: GenderDisplay = "prefer_not_to_say";

export const GENDER_OPTIONS: { value: GenderDisplay; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export function isGenderDisplay(value: unknown): value is GenderDisplay {
  return (
    value === "male" || value === "female" || value === "prefer_not_to_say"
  );
}

export function parseGenderDisplay(value: unknown): GenderDisplay {
  return isGenderDisplay(value) ? value : GENDER_DISPLAY_DEFAULT;
}

/** Screen-reader label for the visitor Network pill. */
export function networkPillAriaLabel(
  gender: GenderDisplay,
  count: number,
): string {
  const people = count === 1 ? "person" : "people";
  if (gender === "male") return `His network, ${count} ${people}`;
  if (gender === "female") return `Her network, ${count} ${people}`;
  return `Network, ${count} ${people}`;
}
