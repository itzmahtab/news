"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

interface StoryImageProps {
  src: string | null;
  color: string;
  label: string;
  className?: string;
  eager?: boolean;
}

/**
 * Remote story image with a branded fallback: if the feed has no image, or
 * the publisher's CDN refuses hot-linking, render a tinted panel instead of a
 * broken icon.
 */
export function StoryImage({ src, color, label, className, eager }: StoryImageProps) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // An image can fail before hydration attaches onError; catch that case.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        aria-hidden="true"
        className={cn("relative flex items-end overflow-hidden p-4", className)}
        style={{
          backgroundColor: color,
          backgroundImage: `radial-gradient(120% 90% at 100% 0%, rgba(255,255,255,0.22), transparent 60%), repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 12px)`,
        }}
      >
        <span className="font-heading text-lg font-semibold tracking-tight text-white/90">
          {label}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("bg-muted object-cover", className)}
    />
  );
}
