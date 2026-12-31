import { useId } from "react";
/**
 * Heritage Indo-Saracenic pointed-arch Taj silhouette mark for GoIndia AI
 * in #376F9D steel-cerulean gradient with an accessible diagonal sheen sweep.
 */
export function GoIndiaMark({ darkSurface = false, className = "h-10 w-10 shrink-0", ...props }) {
    const uid = useId().replace(/:/g, "");
    const gradId = `goindia-grad-${uid}`;
    const cutoutTone = darkSurface
        ? "fill-[#101620]"
        : "fill-[#FAF6F0] dark:fill-[#101620]";
    return (<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false" className={`transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-[1.03] ${className}`} {...props}>
      <defs>
        <linearGradient id={gradId} x1="10" y1="4" x2="54" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={darkSurface ? "#F0A88B" : "#C96740"}/>
          <stop offset="100%" stopColor={darkSurface ? "#D97752" : "#9C411E"}/>
        </linearGradient>
      </defs>

      <path d="M32 3 C41 11 58 17 58 31 V57 Q58 60 55 60 H9 Q6 60 6 57 V31 C6 17 23 11 32 3 Z" fill={`url(#${gradId})`}/>
      <rect x="31.3" y="10.2" width="1.4" height="4.4" className={cutoutTone}/>
      <path d="M32 14 C25.5 16.8 24 23.8 25.8 29 H38.2 C40 23.8 38.5 16.8 32 14 Z" className={cutoutTone}/>
      <path d="M21 23 C18.5 24.5 18.2 27.5 19 29.5 H23 C23.8 27.5 23.5 24.5 21 23 Z" className={cutoutTone}/>
      <path d="M43 23 C40.5 24.5 40.2 27.5 41 29.5 H45 C45.8 27.5 45.5 24.5 43 23 Z" className={cutoutTone}/>
      <rect x="17" y="30.5" width="30" height="27.5" className={cutoutTone}/>
      <rect x="11.2" y="30" width="2.8" height="28" rx="1" className={cutoutTone}/>
      <circle cx="12.6" cy="28.2" r="1.5" className={cutoutTone}/>
      <rect x="50" y="30" width="2.8" height="28" rx="1" className={cutoutTone}/>
      <circle cx="51.4" cy="28.2" r="1.5" className={cutoutTone}/>
      <path d="M27.5 58 V44 C27.5 40 30 37.5 32 36.2 C34 37.5 36.5 40 36.5 44 V58 Z" fill={`url(#${gradId})`}/>
      <path d="M19.5 42 V36 C19.5 34.4 20.6 33.4 21.8 33.4 C23 33.4 24.1 34.4 24.1 36 V42 Z" fill={`url(#${gradId})`}/>
      <path d="M19.5 55 V47 C19.5 45.4 20.6 44.4 21.8 44.4 C23 44.4 24.1 45.4 24.1 47 V55 Z" fill={`url(#${gradId})`}/>
      <path d="M39.9 42 V36 C39.9 34.4 41 33.4 42.2 33.4 C43.4 33.4 44.5 34.4 44.5 36 V42 Z" fill={`url(#${gradId})`}/>
      <path d="M39.9 55 V47 C39.9 45.4 41 44.4 42.2 44.4 C43.4 44.4 44.5 45.4 44.5 47 V55 Z" fill={`url(#${gradId})`}/>
    </svg>);
}
/**
 * Editorial GO India wordmark.
 */
export function GoIndiaWordmark({ darkSurface = false, showTagline = false, className = "", }) {
    const primaryInk = darkSurface ? "text-[#FAF6F0]" : "text-foreground";
    const copperInk = darkSurface ? "text-[#E59876]" : "text-primary";
    const taglineTone = darkSurface ? "text-[#FAF6F0]/80" : "text-muted-foreground";
    return (<span className={`inline-flex flex-col leading-none ${darkSurface ? "drop-shadow-[0_1px_3px_rgba(20,29,43,0.5)]" : ""} ${className}`}>
      <span className="inline-flex items-baseline gap-0 font-sans font-semibold tracking-normal">
        <span className={primaryInk}>GO</span>
        <span className={`font-serif italic font-normal tracking-normal text-[1.2em] ${copperInk}`}>India</span>
      </span>
      {showTagline && (<span className={`mt-1.5 font-sans text-[11px] font-medium uppercase tracking-[0.2em] ${taglineTone}`}>
          Plan India Smarter
        </span>)}
    </span>);
}
