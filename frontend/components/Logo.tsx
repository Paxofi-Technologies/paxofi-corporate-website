import { useId } from "react";
import art from "@/lib/logo.json";

type Props = {
  /** "light" on white, "dark" on Navy (white lettering, blue sun). The header switches by itself, see site.css. */
  tone?: "light" | "dark";
  className?: string;
};

/**
 * The primary logo, "First Light" (Brand Guidelines v1.1 §3, D-040). The shapes are the
 * controlled artwork in lib/logo.json: never redraw, recolour or retype them. Lettering
 * takes the text colour; the sun and the dot of the "i" are coloured in globals.css.
 * Leave clear space of at least 0.66 × its height on every side.
 */
export default function Logo({ tone = "light", className }: Props) {
  const id = `sun-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <span className={`logo logo--${tone}${className ? ` ${className}` : ""}`}>
      <svg viewBox="0 -3 280.2 88.4" fill="currentColor" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id} x1="40" y1="54" x2="70" y2="20" gradientUnits="userSpaceOnUse">
            <stop className="logo-sun-from" offset="0" stopColor="#0066FF" />
            <stop className="logo-sun-to" offset="1" stopColor="#00B4FF" />
          </linearGradient>
        </defs>
        <g transform="translate(-16 -16)">
          <path d={art.mark} />
          <circle cx="55" cy="37" r="21" fill={`url(#${id})`} />
        </g>
        <g transform="translate(78 52.38) scale(0.72)">
          <path d={art.word} />
          <circle className="logo-dot" cx="273.33" cy="-69.26" r="7.38" fill="#0066FF" />
        </g>
        <path transform="translate(103.99 80)" d={art.sub} />
      </svg>
      <span className="visually-hidden">Paxofi Technologies</span>
    </span>
  );
}
