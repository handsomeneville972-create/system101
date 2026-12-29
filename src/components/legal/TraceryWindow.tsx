"use client";

/**
 * Sidebar tracery wireframe for the FAQ page.
 * Concentric pointed arches, partially cropped by the sidebar bottom edge.
 * Decorative only: aria-hidden at the call site.
 */
export function TraceryWindow() {
  return (
    <svg
      viewBox="0 0 220 300"
      className="faq-tracery"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      <g fill="none" stroke="#3A3A3A" strokeWidth="1" opacity="0.5">
        {[0, 1, 2, 3].map((index) => {
          const inset = index * 14;
          const left = 22 + inset;
          const right = 198 - inset;
          const mid = 110;
          const spring = 118 + inset;
          const apex = 26 + inset;
          return (
            <path
              key={index}
              d={`M${left} 300 L${left} ${spring} Q${left} ${spring - 40} ${mid} ${apex} Q${right} ${spring - 40} ${right} ${spring} L${right} 300`}
            />
          );
        })}
        <line x1="110" y1="26" x2="110" y2="300" />
        <line x1="46" y1="196" x2="174" y2="196" />
        <line x1="46" y1="234" x2="174" y2="234" />
        <line x1="46" y1="266" x2="174" y2="266" />
        {[62, 86, 134, 158].map((x) => (
          <line key={x} x1={x} y1="196" x2={x} y2="300" />
        ))}
        <circle cx="110" cy="150" r="12" />
      </g>
    </svg>
  );
}
