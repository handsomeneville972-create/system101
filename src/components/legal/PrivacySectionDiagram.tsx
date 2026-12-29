"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cpu,
  Lock,
  MessageSquare,
  Radio,
  UserRound,
} from "lucide-react";
import { privacyRoomCards } from "@/content/legal/privacy";
import {
  LEGAL_MOTION,
  easeOutCubic,
  prefersReducedMotion,
  scrollToLegalSection,
} from "@/lib/legal/animation";
import { SectionReveal } from "@/components/legal/SectionReveal";

const ROOM_CENTERS = [149, 307, 465, 623, 781];
const ROOM_WIDTH = 158;
const BUILDING_LEFT = 70;
const FLOOR_Y = 334;
const SPRING_Y = 206;
const ARCH_TOP_Y = 146;
const ROOF_Y = 94;

const ROOM_SECTIONS = [
  "what-we-collect",
  "security",
  "how-we-use-it",
  "what-we-collect",
  "local-ai-device",
];
const ROOM_NAMES = ["Account", "Chat Vault", "Signals", "Shelf", "Local AI"];
const ROOM_LABELS = [
  ["Account profile,", "settings, identity."],
  ["Chat Vault private", "messages & files."],
  ["Signals votes,", "community decisions."],
  ["Shelf your content,", "your library."],
  ["Local AI on-device,", "private by design."],
];

const ROOM_ICONS = [UserRound, Lock, Radio, MessageSquare, Cpu];

const BOLT_ANGLES = [0, 60, 120, 180, 240, 300];

function archPath(cx: number): string {
  return `M ${cx - 62} ${FLOOR_Y} L ${cx - 62} ${SPRING_Y} A 62 ${SPRING_Y - ARCH_TOP_Y} 0 0 1 ${cx + 62} ${SPRING_Y} L ${cx + 62} ${FLOOR_Y}`;
}

function go(sectionId: string) {
  scrollToLegalSection(sectionId);
}

function RoomIcon({ index, cx }: { index: number; cx: number }) {
  const y = 246;
  if (index === 0) {
    return (
      <g className="pv-room-content" style={{ transitionDelay: `${640 + index * 40}ms` }}>
        <circle cx={cx} cy={y - 22} r="14" className="pv-icon-line" />
        <path
          d={`M ${cx - 27} ${y + 16} C ${cx - 27} ${y - 4}, ${cx - 14} ${y - 6}, ${cx} ${y} C ${cx + 14} ${y - 6}, ${cx + 27} ${y - 4}, ${cx + 27} ${y + 16}`}
          className="pv-icon-line"
        />
        <path d={`M ${cx - 34} ${y + 28} H ${cx + 34}`} className="pv-icon-line-faint" />
      </g>
    );
  }
  if (index === 2) {
    return (
      <g className="pv-room-content" style={{ transitionDelay: `${640 + index * 40}ms` }}>
        <line x1={cx} y1={y + 26} x2={cx} y2={y - 4} className="pv-icon-line" />
        <path d={`M ${cx - 16} ${y - 4} A 16 16 0 0 1 ${cx + 16} ${y - 4}`} className="pv-icon-line" />
        <path d={`M ${cx - 29} ${y + 3} A 29 29 0 0 1 ${cx + 29} ${y + 3}`} className="pv-icon-line" />
        <path d={`M ${cx - 42} ${y + 10} A 42 42 0 0 1 ${cx + 42} ${y + 10}`} className="pv-icon-line-faint" />
        <circle cx={cx} cy={y - 10} r="3" className="pv-icon-fill" />
      </g>
    );
  }
  if (index === 3) {
    const spines = [-36, -25, -13, 2, 14, 26];
    return (
      <g className="pv-room-content" style={{ transitionDelay: `${640 + index * 40}ms` }}>
        {[0, 1, 2].map((shelf) => (
          <line
            key={shelf}
            x1={cx - 45}
            y1={y - 22 + shelf * 25}
            x2={cx + 45}
            y2={y - 22 + shelf * 25}
            className="pv-icon-line"
          />
        ))}
        {spines.map((offset, spineIndex) => (
          <rect
            key={spineIndex}
            x={cx + offset}
            y={y - 16 + (spineIndex % 3) * 25}
            width="8"
            height={(spineIndex % 3 === 0 ? 16 : 13)}
            className="pv-icon-line-faint"
            fill="none"
          />
        ))}
        <line x1={cx - 46} y1={y + 28} x2={cx + 46} y2={y + 28} className="pv-icon-line" />
      </g>
    );
  }
  if (index === 4) {
    return (
      <g className="pv-room-content" style={{ transitionDelay: `${640 + index * 40}ms` }}>
        <rect x={cx - 22} y={y - 20} width="44" height="44" rx="4" className="pv-icon-line" fill="none" />
        <rect x={cx - 11} y={y - 9} width="22" height="22" rx="2" className="pv-icon-line-faint" fill="none" />
        {[-14, -5, 5, 14].map((offset) => (
          <g key={offset}>
            <line x1={cx + offset} y1={y - 28} x2={cx + offset} y2={y - 20} className="pv-icon-line" />
            <line x1={cx + offset} y1={y + 24} x2={cx + offset} y2={y + 32} className="pv-icon-line" />
            <line x1={cx - 30} y1={y + offset} x2={cx - 22} y2={y + offset} className="pv-icon-line" />
            <line x1={cx + 22} y1={y + offset} x2={cx + 30} y2={y + offset} className="pv-icon-line" />
          </g>
        ))}
      </g>
    );
  }
  return null;
}

function RoomCard({
  card,
  index,
}: {
  card: (typeof privacyRoomCards)[number];
  index: number;
}) {
  const Icon = ROOM_ICONS[index] ?? UserRound;
  return (
    <SectionReveal index={index} className="privacy-room-card-wrap">
      <button
        type="button"
        className="privacy-room-card"
        onClick={() => go(card.sectionId)}
        aria-label={`Go to ${card.title} privacy section`}
      >
        <svg className="privacy-room-card-border" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect
            x="1"
            y="1"
            width="98"
            height="98"
            rx="4"
            pathLength="1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
        <span className="privacy-room-card-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="30" height="30">
            <polygon
              points="15,3 33,3 45,15 45,33 33,45 15,45 3,33 3,15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
          <Icon size={14} strokeWidth={1.7} />
        </span>
        <span className="privacy-room-card-copy">
          <span className="privacy-room-card-kicker">{card.room}</span>
          <span className="privacy-room-card-title">{card.title}</span>
          <span className="privacy-room-card-desc">{card.description}</span>
        </span>
      </button>
    </SectionReveal>
  );
}

export function PrivacySectionDiagram() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dialRef = useRef<SVGGElement | null>(null);
  const boltRefs = useRef<(SVGGElement | null)[]>([]);
  const [inView, setInView] = useState(false);
  const [vaultHover, setVaultHover] = useState(false);
  const angleRef = useRef(0);
  const boltRef = useRef(0);
  const frameRef = useRef(0);
  const vaultCenter = ROOM_CENTERS[1];

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (prefersReducedMotion()) {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const paintGate = (angle: number, bolt: number) => {
    angleRef.current = angle;
    boltRef.current = bolt;
    dialRef.current?.setAttribute("transform", `rotate(${angle.toFixed(3)})`);
    boltRefs.current.forEach((boltGroup, index) => {
      if (!boltGroup) return;
      boltGroup.setAttribute(
        "transform",
        `rotate(${BOLT_ANGLES[index]}) translate(${bolt.toFixed(3)} 0)`,
      );
    });
  };

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      paintGate(0, 0);
      return;
    }
    const start = performance.now();
    const duration = LEGAL_MOTION.duration.slow;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(t);
      paintGate(90 * eased, 6 * eased);
      if (t < 1) {
        frameRef.current = window.requestAnimationFrame(step);
      } else {
        frameRef.current = 0;
        paintGate(90, 6);
      }
    };
    frameRef.current = window.requestAnimationFrame(step);
    return () => {
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [inView]);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) return;
    const from = angleRef.current;
    const target = vaultHover ? 135 : 90;
    if (Math.abs(from - target) < 0.01) return;
    const start = performance.now();
    const duration = vaultHover ? LEGAL_MOTION.duration.reveal : LEGAL_MOTION.duration.reveal;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = easeOutCubic(t);
      paintGate(from + (target - from) * eased, boltRef.current);
      if (t < 1) {
        frameRef.current = window.requestAnimationFrame(step);
      } else {
        frameRef.current = 0;
      }
    };
    frameRef.current = window.requestAnimationFrame(step);
    return () => {
      if (frameRef.current) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      }
    };
  }, [inView, vaultHover]);

  const handleKey = (
    event: React.KeyboardEvent<SVGGElement>,
    sectionId: string,
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      go(sectionId);
    }
  };

  return (
    <div ref={wrapRef}>
      <section
        className={`privacy-section-card${inView ? " is-in-view" : ""}`}
        aria-labelledby="privacy-section-caption"
      >
        <div className="privacy-section-figure">
          <svg
            className="privacy-section-svg"
            viewBox="0 0 920 420"
            role="img"
            aria-labelledby="privacy-section-caption"
          >
            <defs>
              <pattern id="pv-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M24 0H0V24" fill="none" stroke="currentColor" strokeWidth="0.4" />
              </pattern>
            </defs>
            <rect className="pv-grid-bg" x="0" y="0" width="920" height="420" fill="url(#pv-grid)" />

            <g className="pv-reg" aria-hidden="true">
              <path d="M16 30V16H30M890 16H904V30M16 390V404H30M890 404H904V390" />
            </g>
            <text className="pv-mono pv-caption" x="24" y="18">
              FIG. 01 — PRIVACY SECTION
            </text>
            <text className="pv-mono pv-scale" x="896" y="18" textAnchor="end">
              SCALE 1:200
            </text>
            <text className="pv-mono pv-scale" x="200" y="18">
              ELEVATION
            </text>

            {/* roof beam + columns */}
            <path
              d={`M54 ${ROOF_Y + 2} L124 68 H796 L866 ${ROOF_Y + 2}`}
              pathLength="1"
              className="pv-draw pv-roof-line"
            />
            <path
              d={`M62 ${ROOF_Y + 10} H858`}
              pathLength="1"
              className="pv-draw pv-roof-line-faint"
            />
            {Array.from({ length: 6 }, (_, index) => {
              const x = BUILDING_LEFT + index * ROOM_WIDTH - 4;
              return (
                <line
                  key={x}
                  x1={x}
                  y1={ROOF_Y + 4}
                  x2={x}
                  y2={FLOOR_Y}
                  pathLength="1"
                  className="pv-draw pv-column"
                  style={{ transitionDelay: `${index * 30}ms` }}
                />
              );
            })}
            <line
              x1="54"
              y1={FLOOR_Y}
              x2="866"
              y2={FLOOR_Y}
              pathLength="1"
              className="pv-draw pv-ground"
            />
            {Array.from({ length: 34 }, (_, index) => {
              const x = 70 + index * 23;
              return (
                <line
                  key={x}
                  x1={x}
                  y1={FLOOR_Y + 2}
                  x2={x - 8}
                  y2={FLOOR_Y + 12}
                  className="pv-ground-hatch"
                  style={{ transitionDelay: `${index * 10}ms` }}
                />
              );
            })}

            {/* arches */}
            {ROOM_CENTERS.map((cx, index) => (
              <g key={cx}>
                <path
                  d={archPath(cx)}
                  pathLength="1"
                  className="pv-draw pv-arch"
                  style={{ transitionDelay: `${index * 80}ms` }}
                />
                <line
                  x1={cx - 62}
                  y1={SPRING_Y}
                  x2={cx + 62}
                  y2={SPRING_Y}
                  pathLength="1"
                  className="pv-draw pv-arch-spring"
                  style={{ transitionDelay: `${index * 80 + 80}ms` }}
                />
              </g>
            ))}

            {/* room content icons */}
            {ROOM_CENTERS.map((cx, index) => (
              <RoomIcon key={cx} index={index} cx={cx} />
            ))}

            {/* Chat Vault door */}
            <g className="pv-room-content pv-vault" style={{ transitionDelay: "640ms" }}>
              <g transform={`translate(${vaultCenter} 246)`}>
                <circle r="48" className="pv-vault-ring" />
                <circle r="42" className="pv-vault-ring-soft" />
                <g ref={dialRef} className="pv-vault-dial">
                  <circle r="34" className="pv-vault-dial-ring" />
                  <circle r="23" className="pv-vault-dial-ring-soft" />
                  <line x1="0" y1="-30" x2="0" y2="-18" className="pv-vault-spoke" />
                  <line x1="0" y1="18" x2="0" y2="30" className="pv-vault-spoke" />
                  <line x1="-30" y1="0" x2="-18" y2="0" className="pv-vault-spoke" />
                  <line x1="18" y1="0" x2="30" y2="0" className="pv-vault-spoke" />
                  <circle r="8" className="pv-vault-hub" />
                </g>
                {BOLT_ANGLES.map((angle, index) => (
                  <g key={angle}>
                    <g
                      ref={(node) => {
                        boltRefs.current[index] = node;
                      }}
                      transform={`rotate(${angle})`}
                    >
                      <rect x="30" y="-2.4" width="9" height="4.8" rx="1" className="pv-vault-bolt" />
                    </g>
                  </g>
                ))}
              </g>
            </g>

            {/* leader lines + labels */}
            {ROOM_CENTERS.map((cx, index) => (
              <g key={cx}>
                <line
                  x1={cx}
                  y1="64"
                  x2={cx}
                  y2={ROOF_Y - 4}
                  pathLength="1"
                  className="pv-draw pv-leader"
                  style={{ transitionDelay: `${index * 80}ms` }}
                />
                <g
                  className="pv-label"
                  style={{ transitionDelay: `${index * 80}ms` }}
                  onClick={() => go(ROOM_SECTIONS[index])}
                >
                  <text className="pv-mono pv-label-num" x={cx - 62} y="35">
                    {String(index + 1).padStart(2, "0")}
                  </text>
                  <text className="pv-label-title" x={cx - 46} y="35">
                    {ROOM_NAMES[index]}
                  </text>
                  <text className="pv-label-desc" x={cx - 62} y="46">
                    {ROOM_LABELS[index][0]}
                  </text>
                  <text className="pv-label-desc" x={cx - 62} y="56">
                    {ROOM_LABELS[index][1]}
                  </text>
                </g>
              </g>
            ))}

            {/* dimensions */}
            <g className="pv-dimensions" aria-hidden="true">
              <line x1="70" y1="356" x2="860" y2="356" pathLength="1" className="pv-draw pv-dim-line" />
              {[70, 228, 386, 544, 702, 860].map((x) => (
                <line key={x} x1={x} y1="350" x2={x} y2="362" pathLength="1" className="pv-draw pv-dim-tick" />
              ))}
              <text className="pv-mono pv-dim-text" x="149" y="372" textAnchor="middle">
                12.00 m
              </text>
              <text className="pv-mono pv-dim-text" x="465" y="372" textAnchor="middle">
                18.00 m
              </text>
              <text className="pv-mono pv-dim-text" x="781" y="372" textAnchor="middle">
                8.200 m
              </text>
              <text className="pv-mono pv-section-label" x="70" y="398">
                SECTION B-B
              </text>
              <text className="pv-mono pv-section-label" x="465" y="398" textAnchor="middle">
                PRIVACY / SECTION MODEL
              </text>
              <text className="pv-mono pv-section-label" x="860" y="398" textAnchor="end">
                DE&apos;SYSTEM — PRIVACY SECTION
              </text>
              <text className="pv-mono pv-coords" x="860" y="412" textAnchor="end">
                X 128.40  Y 24.00
              </text>
            </g>

            {/* interactive room hit areas */}
            {ROOM_CENTERS.map((cx, index) => (
              <g
                key={cx}
                role="button"
                tabIndex={0}
                aria-label={`Go to ${ROOM_NAMES[index]} privacy section`}
                className="pv-room-hit"
                onClick={() => go(ROOM_SECTIONS[index])}
                onKeyDown={(event) => handleKey(event, ROOM_SECTIONS[index])}
                onPointerEnter={() => {
                  if (index === 1) setVaultHover(true);
                }}
                onPointerLeave={() => {
                  if (index === 1) setVaultHover(false);
                }}
                onFocus={() => {
                  if (index === 1) setVaultHover(true);
                }}
                onBlur={() => {
                  if (index === 1) setVaultHover(false);
                }}
              >
                <rect
                  x={cx - 78}
                  y={ROOF_Y}
                  width="156"
                  height={FLOOR_Y - ROOF_Y}
                  fill="rgba(0,0,0,0)"
                />
              </g>
            ))}
          </svg>
          <span id="privacy-section-caption" className="sr-only">
            Architectural section cutaway of De&apos;System rooms: Account, Chat
            Vault, Signals, Shelf and Local AI.
          </span>
        </div>

        <div className="privacy-room-cards" aria-label="Privacy room cards">
          {privacyRoomCards.map((card, index) => (
            <RoomCard key={card.room} card={card} index={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
