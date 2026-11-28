"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  client: string;
  slot: string;
  className?: string;
}

/** Manual AdSense unit. Renders nothing unless client + slot are configured. */
export function AdSlot({ client, slot, className }: AdSlotProps) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!client || !slot || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or a not-yet-approved account: fail silently.
    }
  }, [client, slot]);

  if (!client || !slot) return null;

  return (
    <aside aria-label="Advertisement" className={className}>
      <p className="mb-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground">
        Advertisement
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
