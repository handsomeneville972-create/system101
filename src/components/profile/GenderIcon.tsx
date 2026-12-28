import type { GenderDisplay } from "@/lib/gender";

/** Monochrome gender symbols used by the Network pill and gender picker. */
export function GenderIcon({
  value,
  size = 18,
  className = "",
}: {
  value: GenderDisplay;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {value === "male" ? (
        <>
          <circle cx="10" cy="14" r="5.5" />
          <path d="M14.1 9.9 20 4" />
          <path d="M15 4h5v5" />
        </>
      ) : value === "female" ? (
        <>
          <circle cx="12" cy="9" r="5.5" />
          <path d="M12 14.5V22" />
          <path d="M8.5 18.2h7" />
        </>
      ) : (
        <circle cx="12" cy="12" r="8.5" />
      )}
    </svg>
  );
}

export default GenderIcon;
