import { useId, type SVGProps } from "react";

/**
 * Heritage Indo-Saracenic pointed-arch Taj silhouette mark for GoIndia AI
 * in #376F9D steel-cerulean gradient with an accessible diagonal sheen sweep.
 */
export function GoIndiaMark({
  darkSurface = false,
  className = "h-10 w-10 shrink-0",
  ...props
}: SVGProps<SVGSVGElement> & { darkSurface?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `goindia-grad-${uid}`;
  const sheenId = `goindia-sheen-${uid}`;
  const clipId = `goindia-arch-${uid}`;

  const cutoutTone = darkSurface
    ? "fill-[#14151A]"
    : "fill-[#F8F6F0] dark:fill-[#14151A]";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={`transition-transform duration-300 ease-out group-hover:scale-[1.04] ${className}`}
      {...props}
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={darkSurface ? "#85BDEA" : "#5693C4"} />
          <stop offset="50%" stopColor={darkSurface ? "#5394C7" : "#376F9D"} />
          <stop offset="100%" stopColor={darkSurface ? "#376F9D" : "#224A6B"} />
        </linearGradient>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d="M32 3 C41 11 58 17 58 31 V57 Q58 60 55 60 H9 Q6 60 6 57 V31 C6 17 23 11 32 3 Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <path
          d="M32 3 C41 11 58 17 58 31 V57 Q58 60 55 60 H9 Q6 60 6 57 V31 C6 17 23 11 32 3 Z"
          fill={`url(#${gradId})`}
        />
        <rect x="31.3" y="10.2" width="1.4" height="4.4" className={cutoutTone} />
        <path
          d="M32 14 C25.5 16.8 24 23.8 25.8 29 H38.2 C40 23.8 38.5 16.8 32 14 Z"
          className={cutoutTone}
        />
        <path
          d="M21 23 C18.5 24.5 18.2 27.5 19 29.5 H23 C23.8 27.5 23.5 24.5 21 23 Z"
          className={cutoutTone}
        />
        <path
          d="M43 23 C40.5 24.5 40.2 27.5 41 29.5 H45 C45.8 27.5 45.5 24.5 43 23 Z"
          className={cutoutTone}
        />
        <rect x="17" y="30.5" width="30" height="27.5" className={cutoutTone} />
        <rect x="11.2" y="30" width="2.8" height="28" rx="1" className={cutoutTone} />
        <circle cx="12.6" cy="28.2" r="1.5" className={cutoutTone} />
        <rect x="50" y="30" width="2.8" height="28" rx="1" className={cutoutTone} />
        <circle cx="51.4" cy="28.2" r="1.5" className={cutoutTone} />
        <path
          d="M27.5 58 V44 C27.5 40 30 37.5 32 36.2 C34 37.5 36.5 40 36.5 44 V58 Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M19.5 42 V36 C19.5 34.4 20.6 33.4 21.8 33.4 C23 33.4 24.1 34.4 24.1 36 V42 Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M19.5 55 V47 C19.5 45.4 20.6 44.4 21.8 44.4 C23 44.4 24.1 45.4 24.1 47 V55 Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M39.9 42 V36 C39.9 34.4 41 33.4 42.2 33.4 C43.4 33.4 44.5 34.4 44.5 36 V42 Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M39.9 55 V47 C39.9 45.4 41 44.4 42.2 44.4 C43.4 44.4 44.5 45.4 44.5 47 V55 Z"
          fill={`url(#${gradId})`}
        />
        <rect
          x="0"
          y="-4"
          width="24"
          height="72"
          fill={`url(#${sheenId})`}
          className="goindia-shine-sweep pointer-events-none"
        />
      </g>
    </svg>
  );
}

/**
 * Editorial serif GoIndia AI wordmark in #376F9D steel-cerulean & navy-slate,
 * with a gentle gradient shine across "India".
 */
export function GoIndiaWordmark({
  darkSurface = false,
  showTagline = false,
  className = "",
}: {
  darkSurface?: boolean;
  showTagline?: boolean;
  className?: string;
}) {
  const darkInk = darkSurface ? "text-[#F0F7FC]" : "text-[#1D4262] dark:text-[#F0F7FC]";
  const taglineTone = darkSurface
    ? "text-[#D4E6F5]"
    : "text-[#2B587E] dark:text-[#D4E6F5]";

  return (
    <span className={`inline-flex flex-col leading-none ${className}`}>
      <span className="inline-flex items-baseline font-serif font-semibold tracking-tight">
        <span className={darkInk}>Go</span>
        <span className="goindia-india-gradient">India</span>
      </span>
      {showTagline && (
        <span
          className={`mt-1.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] ${taglineTone}`}
        >
          Plan India Smarter
        </span>
      )}
    </span>
  );
}
