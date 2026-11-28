import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "ghost" | "ink" | "danger" | "yellow";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[0.5rem] font-semibold transition-[background-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:opacity-50 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";
const variants: Record<Variant, string> = {
  primary: "bg-pink text-paper hover:bg-[color-mix(in_srgb,var(--pink),black_8%)] hover:shadow-[0_4px_0_0_var(--blue)]",
  ink: "bg-ink text-paper hover:bg-[color-mix(in_srgb,var(--ink),black_15%)] dark:bg-paper dark:text-ink dark:hover:bg-yellow",
  yellow: "bg-yellow text-ink hover:bg-[color-mix(in_srgb,var(--yellow),black_8%)]",
  ghost: "border-[1.5px] border-line text-fg hover:bg-surface-2",
  danger: "border-[1.5px] border-danger/50 text-danger hover:bg-danger/10",
};
const sizes: Record<Size, string> = { sm: "h-8 px-3 text-sm", md: "h-11 px-5 text-[0.95rem]" };

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cx(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

const fieldBase =
  "w-full rounded-[0.5rem] border border-line bg-surface px-3 text-fg placeholder:text-muted/80 transition-colors duration-150 focus:outline-2 focus:outline-offset-2 focus:outline-pink aria-[invalid=true]:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(fieldBase, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(fieldBase, "py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(fieldBase, "h-11", className)} {...props} />;
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor: string;
  error?: string | null;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium tracking-wide">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const inkBg: Record<string, string> = {
  pink: "bg-pink text-paper",
  blue: "bg-blue text-paper",
  yellow: "bg-yellow text-ink",
  mint: "bg-mint text-paper",
  ink: "bg-ink text-paper dark:bg-paper dark:text-ink",
  muted: "bg-surface-2 text-fg",
};

export function Badge({ color = "muted", className, children }: { color?: string; className?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        "stamp inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider",
        inkBg[color] ?? inkBg.muted,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx("rounded-[0.5rem] border border-line bg-surface shadow-[0_2px_12px_rgba(28,28,94,0.06)]", className)}>
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[0.5rem] border-2 border-dashed border-line px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-yellow text-ink [&_svg]:size-6">{icon}</div>
      <p className="text-lg font-semibold">{title}</p>
      {body ? <p className="max-w-md text-sm text-muted">{body}</p> : null}
      {action}
    </div>
  );
}
