import {
  Download,
  Eye,
  MessageSquareWarning,
  Pencil,
  Trash2,
  Hand,
} from "lucide-react";
import { SectionReveal } from "@/components/legal/SectionReveal";
import { LEGAL_SUPPORT_EMAIL } from "@/lib/legal/legal-nav";

const ARCHES = [
  {
    title: "Access",
    description: "Ask what personal data we hold about you.",
    href: `mailto:${LEGAL_SUPPORT_EMAIL}?subject=${encodeURIComponent("Privacy access request")}`,
    icon: Eye,
  },
  {
    title: "Correct",
    description: "Fix inaccurate profile or account information.",
    href: `mailto:${LEGAL_SUPPORT_EMAIL}?subject=${encodeURIComponent("Privacy correction request")}`,
    icon: Pencil,
  },
  {
    title: "Delete",
    description: "Delete content or your account from Settings.",
    href: "/settings",
    icon: Trash2,
  },
  {
    title: "Object",
    description: "Contact support to object to processing.",
    href: `mailto:${LEGAL_SUPPORT_EMAIL}?subject=${encodeURIComponent("Privacy objection")}`,
    icon: Hand,
  },
  {
    title: "Export",
    description: "Download a JSON copy of your data from Settings.",
    href: "/settings",
    icon: Download,
  },
  {
    title: "Complain",
    description: "Contact support first, then your data protection authority.",
    href: `mailto:${LEGAL_SUPPORT_EMAIL}?subject=${encodeURIComponent("Privacy complaint")}`,
    icon: MessageSquareWarning,
  },
] as const;

export function RightsArches() {
  return (
    <div className="rights-arches" aria-label="Your privacy rights">
      {ARCHES.map((item, index) => {
        const Icon = item.icon;
        return (
          <SectionReveal key={item.title} index={index} className="rights-arch-wrap">
            <a href={item.href} className="rights-arch">
              <svg
                className="rights-arch-frame"
                viewBox="0 0 160 150"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M12 144 V60 A68 50 0 0 1 148 60 V144"
                  pathLength="1"
                  className="rights-arch-line"
                />
                <path
                  d="M20 144 V62 A60 44 0 0 1 140 62 V144 Z"
                  className="rights-arch-door"
                />
                <path
                  d="M12 144 H148"
                  pathLength="1"
                  className="rights-arch-base"
                />
              </svg>
              <span className="rights-arch-content">
                <span className="rights-arch-icon" aria-hidden="true">
                  <Icon size={16} strokeWidth={1.7} />
                </span>
                <span className="rights-arch-title">{item.title}</span>
                <span className="rights-arch-desc">{item.description}</span>
              </span>
            </a>
          </SectionReveal>
        );
      })}
    </div>
  );
}
