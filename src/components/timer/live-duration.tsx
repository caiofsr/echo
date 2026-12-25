import { useEffect, useState } from "react";
import { duration } from "../../lib/timer-input";

/**
 * Seconds counted by the server, kept ticking on screen until the next refresh.
 * Give it the query's `dataUpdatedAt` as `key`, so each refresh restarts the count.
 */
export function LiveDuration({
  seconds,
  running,
}: {
  seconds: number;
  running: boolean;
}) {
  const [baseline] = useState(() => performance.now());
  const [now, setNow] = useState(baseline);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(performance.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return duration(seconds + (running ? (now - baseline) / 1000 : 0));
}
