import type { SVGProps } from "react";

/**
 * Mercury 3 Nine: the sign for Mercury (horns, ring, cross) with three rows of three dots in the ring.
 * src/app/icon.svg and scripts/make-icons.mjs draw the same shapes. Change all three together.
 */
export function MercuryMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <g fill="none" stroke="#f6c02d" strokeWidth="4.5" strokeLinecap="round">
        <path d="M20 6a12 9 0 0 0 24 0" />
        <circle cx="32" cy="29" r="14" />
        <path d="M32 43v15M24 51.5h16" />
      </g>
      <g fill="#ffffff">
        {[23, 29, 35].flatMap((y) => [26, 32, 38].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />))}
      </g>
    </svg>
  );
}

/** Zodiac Gemini: the sign for Gemini, two pillars joined at both ends. */
export function GeminiMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden {...props}>
      <g fill="none" strokeWidth="4.5" strokeLinecap="round">
        <path d="M12 9q20 11 40 0M12 55q20-11 40 0" stroke="#f6c02d" />
        <path d="M24 14.5v35M40 14.5v35" stroke="#ffffff" />
      </g>
    </svg>
  );
}
