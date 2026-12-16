import * as Sentry from "@sentry/react";
import { owlee } from "../config/observability";

let started = false;

/** Starts browser error tracking on the production host only. */
export function startErrorTracking() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (window.location.hostname !== owlee.host) return;
  Sentry.init({
    dsn: owlee.dsn,
    environment: "production",
  });
}

export function reportError(error: unknown) {
  Sentry.captureException(error);
}
