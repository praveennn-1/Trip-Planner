"use client";

import { useEffect, useState } from "react";
import { CameraOff } from "lucide-react";

export function PlaceCardImage({
  src,
  alt,
  placeName,
  fallbackLabel,
  className = "",
}) {
  const [imgSrc, setImgSrc] = useState(src || null);
  const [retried, setRetried] = useState(false);

  useEffect(() => {
    setImgSrc(src || null);
    setRetried(false);
  }, [src]);

  // Never substitute unverified/shared stock or random nearby images — show clean "Photo needed" placeholder
  if (!imgSrc) {
    return (
      <div
        role="img"
        aria-label={alt || `${placeName || "Place"} — photo needed`}
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#e5d8bf] px-3 text-center text-[#55483a]"
      >
        <CameraOff className="h-5 w-5 text-[#8f3d1a]/75" aria-hidden="true" />
        <span className="font-serif text-sm italic">Photo needed</span>
        {fallbackLabel && (
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#55483a]/80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt || placeName || "Tourist place"}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (!retried && src) {
          setRetried(true);
          window.setTimeout(() => {
            setImgSrc(`${src}${src.includes("?") ? "&" : "?"}retry=1`);
          }, 900);
          return;
        }
        setImgSrc(null);
      }}
    />
  );
}
