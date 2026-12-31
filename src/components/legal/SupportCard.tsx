"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { LEGAL_SUPPORT_EMAIL } from "@/lib/legal/legal-nav";

export function SupportCard({
  title = "Questions about these Terms?",
  copy = "Contact us and we will get back to you.",
}: {
  title?: string;
  copy?: string;
} = {}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copyEmail = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(LEGAL_SUPPORT_EMAIL);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const input = document.createElement("textarea");
        input.value = LEGAL_SUPPORT_EMAIL;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        ok = document.execCommand("copy");
        input.remove();
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
    if (ok) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section className="legal-support" aria-labelledby="legal-support-title">
      <span className="legal-support-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="46" height="46">
          <polygon
            points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        <Mail size={18} strokeWidth={1.7} aria-hidden="true" />
      </span>
      <div className="legal-support-copy-wrap">
        <h2 id="legal-support-title" className="legal-support-title">
          {title}
        </h2>
        <p className="legal-support-copy">
          {copy}
        </p>
      </div>
      <div className="legal-support-pill-wrap">
        <div className="legal-support-pill">
          <a
            href={`mailto:${LEGAL_SUPPORT_EMAIL}`}
            className="legal-support-mailto"
            aria-label={`Email De'System support at ${LEGAL_SUPPORT_EMAIL}`}
          >
            {LEGAL_SUPPORT_EMAIL}
          </a>
          <button
            type="button"
            className="legal-support-copy-btn"
            onClick={() => void copyEmail()}
            aria-label={copied ? "Support email copied" : "Copy support email"}
            title={copied ? "Copied" : "Copy email"}
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          </button>
        </div>
        <span
          role="status"
          aria-live="polite"
          className={`legal-support-copied${copied ? " is-visible" : ""}`}
        >
          {copied ? "Copied" : ""}
        </span>
      </div>
    </section>
  );
}
