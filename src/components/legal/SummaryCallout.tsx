import type { ReactNode } from "react";

export function SummaryCallout({ children }: { children: ReactNode }) {
  return (
    <aside className="legal-summary" aria-label="In short">
      <span className="legal-summary-label">In short</span>
      <p className="legal-summary-text">{children}</p>
    </aside>
  );
}

export function HeroSummary({
  children,
  icon = "shield",
}: {
  children: ReactNode;
  icon?: "shield" | "info";
}) {
  return (
    <aside className="legal-hero-summary" aria-label="In short">
      <span className="legal-hero-summary-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="42" height="42">
          <polygon
            points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        {icon === "info" ? (
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
          >
            <path d="M12 10.2v5.6" />
            <circle cx="12" cy="7.1" r="1" fill="currentColor" stroke="none" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M12 3l7 3v5c0 4.5-2.8 7.9-7 10-4.2-2.1-7-5.5-7-10V6l7-3z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        )}
      </span>
      <div className="legal-hero-summary-copy">
        <p className="legal-hero-summary-label">In short</p>
        <p className="legal-hero-summary-text">{children}</p>
      </div>
    </aside>
  );
}
