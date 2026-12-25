import { TooltipProvider } from "../components/ui/tooltip";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/empty-state";
import { Toaster } from "../components/ui/sonner";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import styles from "../styles.css?url";
import { owlee } from "../config/observability";
import { reportError } from "../lib/error-tracking";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#121211" },
        { title: "Echo · Seu trabalho, no seu ritmo" },
      ],
      links: [
        { rel: "icon", href: "/favicon.ico", sizes: "any" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
        { rel: "stylesheet", href: styles },
      ],
      scripts: [
        {
          src: owlee.trackerUrl,
          defer: true,
          "data-site": owlee.site,
          // The tracker stays silent on any other host, such as localhost.
          "data-domains": owlee.host,
        },
      ],
    }),
    // The shell also wraps the error and not-found screens below.
    shellComponent: Shell,
    component: Root,
    notFoundComponent: () => (
      <main className="reauth">
        <EmptyState
          icon="directory"
          title="Página não encontrada"
          description="O endereço pode ter mudado ou não existe mais."
          headingLevel={1}
          actions={
            <a className="button button-primary" href="/">
              Voltar ao Echo
            </a>
          }
        />
      </main>
    ),
    errorComponent: ({ error }) => <RootError error={error} />,
  },
);
function RootError({ error }: { error: unknown }) {
  const router = useRouter();
  useEffect(() => reportError(error), [error]);
  return (
    <main className="reauth">
      <EmptyState
        icon="loading"
        title="Não foi possível abrir o Echo"
        description="Confira sua conexão e tente novamente."
        headingLevel={1}
        actions={
          <Button onClick={() => void router.invalidate()}>
            Tentar novamente
          </Button>
        }
      />
    </main>
  );
}
function Root() {
  return (
    <TooltipProvider>
      <Outlet />
    </TooltipProvider>
  );
}
function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}
