import Link from "next/link";

export function EmptyState({
  title = "The wires are quiet",
  message = "We couldn't reach any news feeds just now. They refresh every few minutes — try again shortly.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-sm border border-dashed border-border/50 px-6 py-14 text-center">
      <span className="h-3 w-3 rounded-full bg-signal" aria-hidden="true" />
      <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{message}</p>
      <Link
        href="/"
        className="rounded-sm bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Reload front page
      </Link>
    </div>
  );
}
