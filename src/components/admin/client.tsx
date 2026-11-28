"use client";

import { useState, type ComponentProps } from "react";
import { Copy, Check } from "lucide-react";
import { buttonClass } from "@/components/ui";

/** Submit button that asks for confirmation first (destructive actions). */
export function ConfirmButton({
  message,
  variant = "danger",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { message: string; variant?: "danger" | "ghost" | "primary" }) {
  return (
    <button
      {...props}
      type="submit"
      className={buttonClass(variant, "sm", className)}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

export function CopyButton({ text, label, raw }: { text: string; label: string; raw?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={buttonClass("ghost", "sm")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(raw ? text : new URL(text, location.origin).toString());
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {}
      }}
    >
      {done ? <Check /> : <Copy />} {label}
    </button>
  );
}
