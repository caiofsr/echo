import { createFileRoute } from "@tanstack/react-router";
import { HoursPage } from "../components/timer/hours-page";
import { boardQueryOptions } from "../queries/board";
import { directoryQueryOptions } from "../queries/directory";

export const Route = createFileRoute("/_app/hours")({
  // Prefetching never throws, so the page can still show its own error banner.
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.prefetchQuery(directoryQueryOptions),
      queryClient.prefetchQuery(boardQueryOptions),
    ]),
  component: HoursPage,
});
