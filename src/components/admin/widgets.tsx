import type { ReactNode } from "react";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { Badge, Card, cx } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";

export function PageTitle({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[2.25rem] font-bold leading-tight tracking-tight">{title}</h1>
        {sub ? <p className="mt-1 text-muted">{sub}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Notice({ kind = "ok", children }: { kind?: "ok" | "error"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cx(
        "mb-6 flex items-center gap-2 rounded-[0.5rem] px-4 py-3 text-sm font-semibold [&_svg]:size-4",
        kind === "ok" ? "bg-yellow text-ink" : "border-[1.5px] border-danger/40 bg-danger/10 text-danger",
      )}
    >
      {kind === "ok" ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
      {children}
    </p>
  );
}

const tileInk: Record<string, string> = {
  pink: "bg-pink",
  blue: "bg-blue",
  yellow: "bg-yellow",
  mint: "bg-mint",
};

export function StatTile({
  label,
  value,
  locale,
  ink = "blue",
  hint,
  className,
}: {
  label: string;
  value: number;
  locale: Locale;
  ink?: keyof typeof tileInk;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cx("relative overflow-hidden p-5", className)}>
      <span className={cx("absolute left-0 top-0 h-full w-1.5", tileInk[ink])} aria-hidden="true" />
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{formatNumber(value, locale)}</p>
      {hint ? <p className="mt-1 font-mono text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}

/**
 * Single-series vertical bars (one hue → no legend needed; the title names it).
 * Native SVG <title> gives a per-bar hover tooltip; a <details> table is the
 * accessible data view.
 */
export function BarChart({
  data,
  locale,
  label,
  tableLabel,
  height = 180,
}: {
  data: { key: string; label: string; value: number }[];
  locale: Locale;
  label: string;
  tableLabel: string;
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = Math.max(1, data.length);
  const W = 600;
  const padL = 34;
  const padB = 22;
  const innerW = W - padL;
  const innerH = height - padB - 8;
  const step = innerW / n;
  const barW = Math.max(2, step - 2); // 2px surface gap between adjacent bars
  const ticks = [...new Set([0, Math.round(max / 2), max])];
  const labelEvery = Math.ceil(n / 7);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} className="h-auto w-full overflow-visible">
        {ticks.map((tick) => {
          const y = 8 + innerH - (tick / max) * innerH;
          return (
            <g key={tick}>
              <line x1={padL} x2={W} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--muted)" className="font-mono">
                {formatNumber(tick, locale)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.value / max) * innerH;
          const x = padL + i * step + 1;
          const y = 8 + innerH - h;
          const r = Math.min(4, barW / 2, h);
          // Rounded data-end, square at the baseline.
          const path = h <= 0
            ? ""
            : `M${x},${8 + innerH} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${8 + innerH} Z`;
          return (
            <g key={d.key} className="group">
              {/* Hit target taller than the mark */}
              <rect x={x} y={8} width={barW} height={innerH} fill="transparent">
                <title>{`${d.label}: ${formatNumber(d.value, locale)}`}</title>
              </rect>
              {path ? <path d={path} fill="var(--blue)" className="pointer-events-none transition-opacity duration-150 group-hover:opacity-75" /> : null}
              {i % labelEvery === 0 ? (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--muted)" className="font-mono">
                  {d.label}
                </text>
              ) : null}
            </g>
          );
        })}
        <line x1={padL} x2={W} y1={8 + innerH} y2={8 + innerH} stroke="var(--fg)" strokeWidth="1" />
      </svg>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-fg">{tableLabel}</summary>
        <table className="mt-2 w-full max-w-sm text-left font-mono text-xs">
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-b border-line">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-right tabular-nums">{formatNumber(d.value, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** Ranked horizontal bars; value labels in text ink, bar carries magnitude only. */
export function BarList({
  rows,
  locale,
  empty,
}: {
  rows: { label: ReactNode; value: number; key: string }[];
  locale: Locale;
  empty: string;
}) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-1.5">
      {rows.map((r) => (
        <li key={r.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-[4px] px-2.5 py-1.5 text-sm">
          <span
            className="absolute inset-y-0 left-0 rounded-[4px] bg-blue/20"
            style={{ width: `${(r.value / max) * 100}%` }}
            aria-hidden="true"
          />
          <span className="relative min-w-0 truncate">{r.label}</span>
          <span className="relative font-mono tabular-nums">{formatNumber(r.value, locale)}</span>
        </li>
      ))}
    </ul>
  );
}

export function HealthRow({ label, ok, detail }: { label: string; ok: boolean; detail?: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span className="flex items-center gap-2 font-medium [&_svg]:size-4">
        {ok ? <CheckCircle2 className="text-mint" aria-hidden="true" /> : <AlertTriangle className="text-danger" aria-hidden="true" />}
        {label}
      </span>
      <span className="flex items-center gap-2 font-mono text-xs text-muted">
        {detail}
        <Badge color={ok ? "mint" : "pink"}>{ok ? "OK" : "DOWN"}</Badge>
      </span>
    </li>
  );
}

export function Section({ title, children, className, actions }: { title: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <Card className={cx("p-5", className)}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}

export const th = "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-muted";
export const td = "px-3 py-2.5 align-top";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[0.5rem] border border-line bg-surface">
      <table className="w-full min-w-[640px] text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_tr:hover]:bg-surface-2/60">
        {children}
      </table>
    </div>
  );
}
