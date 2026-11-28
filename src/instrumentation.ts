import type { Instrumentation } from "next";

export function register() {}

/** Server errors are persisted to D1 (error_logs) and surface in /admin/monitoring. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const e = err as Error & { digest?: string };
  const message = e instanceof Error ? e.message : String(err);
  // Expected control-flow errors are not failures.
  if (/NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR)/.test(message) || /NEXT_(REDIRECT|NOT_FOUND)/.test(String(e.digest ?? ""))) return;
  try {
    const { logError } = await import("./lib/audit");
    await logError({
      message: `[${context.routeType}] ${message}`,
      digest: e.digest,
      path: request.path,
      method: request.method,
      stack: e.stack,
    });
  } catch (logErr) {
    console.error("[onRequestError] could not persist", logErr);
  }
  console.error(err);
};
