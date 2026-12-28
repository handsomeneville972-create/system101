"use client";

import { GENDER_OPTIONS, type GenderDisplay } from "@/lib/gender";
import { GenderIcon } from "./GenderIcon";

/** Three monochrome octagon-cut option cards; one selection at a time. */
export function GenderPicker({
  value,
  onChange,
  disabled = false,
  compact = false,
}: {
  value: GenderDisplay;
  onChange: (value: GenderDisplay) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`mp-gender-row ${compact ? "mp-gender-row--compact" : ""}`}
      role="radiogroup"
      aria-label="Gender"
    >
      {GENDER_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className="mp-gender-card"
            data-selected={selected ? "true" : "false"}
          >
            <span className="mp-gender-card-inner">
              <span className="mp-gender-card-icon">
                <GenderIcon value={option.value} size={compact ? 18 : 22} />
              </span>
              <span className="mp-gender-card-label">{option.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default GenderPicker;
