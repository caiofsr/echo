import { GlobalTimer } from "../timer/global-timer";
import { Link, Outlet } from "@tanstack/react-router";
import { EchoIcon, type IconName } from "../ui/icons";
import { Button } from "../ui/button";
import { Banner } from "../ui/banner";
import { useSignOut } from "../../hooks/use-sign-out";
import { useOnline } from "../../hooks/use-online";

const links: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Quadro", icon: "board" },
  { to: "/hours", label: "Horas", icon: "hours" },
  { to: "/invoices", label: "Faturas", icon: "invoices" },
  { to: "/clients", label: "Clientes", icon: "clients" },
];
const exact = { exact: true, includeSearch: false } as const;

export function AppShell() {
  const { signOut, error } = useSignOut();
  const online = useOnline();
  return (
    <div className="app">
      <a className="skip-link" href="#content">
        Pular para o conteúdo
      </a>
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link
            className="brand"
            to="/"
            aria-label="Echo, início"
            activeOptions={exact}
          >
            echo<span>.</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="mobile-only"
            aria-label="Sair"
            onClick={() => signOut()}
          >
            <EchoIcon name="logout" size={22} />
          </Button>
        </div>
        <nav className="main-nav" aria-label="Principal">
          {links.map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              className="nav-link"
              activeOptions={exact}
              activeProps={{ className: "selected" }}
            >
              <EchoIcon name={icon} size={22} />
              <span>{label}</span>
            </Link>
          ))}
          <Link
            to="/settings"
            className="nav-link mobile-only"
            aria-label="Configurações"
            activeOptions={exact}
          >
            <EchoIcon name="settings" size={22} />
            <span>Ajustes</span>
          </Link>
        </nav>
        <GlobalTimer />
        <div className="sidebar-foot desktop-only">
          <Link to="/settings" className="nav-link" activeOptions={exact}>
            <EchoIcon name="settings" size={22} />
            <span>Configurações</span>
          </Link>
          <button type="button" className="nav-link" onClick={() => signOut()}>
            <EchoIcon name="logout" size={22} />
            <span>Sair</span>
          </button>
        </div>
      </aside>
      <main id="content" className="workspace" tabIndex={-1}>
        {(error || !online) && (
          <div className="app-banners">
            {!online && (
              <Banner
                tone="warning"
                title="Sem conexão"
                description="Confira sua conexão. A contagem em andamento continua."
              />
            )}
            {error && (
              <Banner
                tone="error"
                role="alert"
                title="Não foi possível sair."
                description="Confira sua conexão e tente novamente."
              />
            )}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
