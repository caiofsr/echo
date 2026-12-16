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
    integrations: [
      // Text, form values and images are masked in the recording: invoices
      // and client data never leave the browser as readable content.
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
      }),
    ],
    // A personal app with one user: record every session, and always keep
    // the moments before an error.
    replaysSessionSampleRate: 1,
    replaysOnErrorSampleRate: 1,
  });
}

export function reportError(error: unknown) {
  Sentry.captureException(error);
}
