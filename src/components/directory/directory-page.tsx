import { useRef, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArchiveDialog, type ArchiveTarget } from "../archive/archive-dialog";
import { ArchiveFilter } from "../archive/archive-filter";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/empty-state";
import { EchoIcon } from "../ui/icons";
import { useListMotion } from "../../hooks/use-list-motion";
import { directoryQueryOptions } from "../../queries/directory";
import { formatHourlyRate } from "../../lib/directory-input";
import { ClientForm, ProjectForm } from "./directory-forms";

type Editor = { kind: "client" | "project"; id?: number } | null;

export function DirectoryPage() {
  const { data } = useSuspenseQuery(directoryQueryOptions);
  const returnFocus = useRef<HTMLElement | null>(null);
  const clientList = useListMotion<HTMLUListElement>();
  const projectList = useListMotion<HTMLUListElement>();
  const [editor, setEditor] = useState<Editor>(null);
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget | null>(
    null,
  );
  const [showArchived, setShowArchived] = useState(false);
  const activeClients = data.clients.filter(
    (client) => client.archiveBatch === null,
  );
  const clients = showArchived
    ? data.clients.filter((client) => client.archiveBatch !== null)
    : activeClients;
  const projects = data.projects.filter(
    (project) => (project.archiveBatch !== null) === showArchived,
  );
  const [notice, setNotice] = useState("");
  const clientNames = new Map(
    data.clients.map((client) => [client.id, client.name]),
  );
  function saved(kind: string) {
    setEditor(null);
    setNotice(`${kind} salvo.`);
    toast.success(`${kind} salvo.`);
  }
  return (
    <section className="directory-page">
      <header className="page-header">
        <h1>Clientes</h1>
        <div className="page-actions">
          <ArchiveFilter
            label="Filtrar cadastros"
            archived={showArchived}
            onChange={setShowArchived}
          />
        </div>
      </header>
      <p className="visually-hidden" role="status">
        {notice}
      </p>
      <div className="directory-columns">
        <section
          className="directory-section card"
          aria-labelledby="clients-heading"
        >
          <div className="card-head">
            <div>
              <h2 id="clients-heading" className="section-title">
                Clientes
              </h2>
              <p className="section-description">
                {clients.length === 1
                  ? "1 cliente"
                  : `${clients.length} clientes`}
                {showArchived ? " arquivados" : ""}
              </p>
            </div>
            <Button
              onClick={(event) => {
                returnFocus.current = event.currentTarget;
                setShowArchived(false);
                setEditor({ kind: "client" });
              }}
            >
              Novo cliente
            </Button>
          </div>
          {clients.length === 0 ? (
            <EmptyState
              icon={showArchived ? "directory" : "clients"}
              title={
                showArchived
                  ? "Nenhum cliente arquivado"
                  : "Nenhum cliente cadastrado"
              }
              description={
                showArchived
                  ? "Clientes arquivados aparecem aqui."
                  : "Comece pelo cliente. Depois, adicione os projetos vinculados a ele."
              }
              headingLevel={3}
              compact
            />
          ) : (
            <ul
              ref={clientList}
              className="directory-list"
              aria-label="Clientes cadastrados"
            >
              {clients.map((client) => (
                <li key={client.id} data-motion-id={client.id}>
                  <div className="directory-copy">
                    <h3>{client.name}</h3>
                    {client.legalName && <p>{client.legalName}</p>}
                  </div>
                  <div className="directory-actions">
                    {!showArchived && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar"
                        aria-label={`Editar cliente ${client.name}`}
                        onClick={(event) => {
                          returnFocus.current = event.currentTarget;
                          setEditor({ kind: "client", id: client.id });
                        }}
                      >
                        <EchoIcon name="edit" size={20} />
                      </Button>
                    )}
                    <Button
                      variant={showArchived ? "outline" : "ghost"}
                      size="sm"
                      aria-label={`${showArchived ? "Restaurar" : "Arquivar"} cliente ${client.name}`}
                      onClick={(event) => {
                        returnFocus.current = event.currentTarget;
                        setArchiveTarget({
                          kind: "client",
                          id: client.id,
                          version: client.version,
                          name: client.name,
                          action: showArchived ? "restore" : "archive",
                        });
                      }}
                    >
                      {showArchived ? "Restaurar" : "Arquivar"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          className="directory-section card"
          aria-labelledby="projects-heading"
        >
          <div className="card-head">
            <div>
              <h2 id="projects-heading" className="section-title">
                Projetos
              </h2>
              <p className="section-description">
                {projects.length === 1
                  ? "1 projeto"
                  : `${projects.length} projetos`}
                {showArchived ? " arquivados" : ""}
              </p>
            </div>
            <Button
              variant="outline"
              disabled={activeClients.length === 0}
              onClick={(event) => {
                returnFocus.current = event.currentTarget;
                setShowArchived(false);
                setEditor({ kind: "project" });
              }}
            >
              Novo projeto
            </Button>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              icon="directory"
              title={
                showArchived
                  ? "Nenhum projeto arquivado"
                  : "Nenhum projeto cadastrado"
              }
              description={
                showArchived
                  ? "Projetos arquivados aparecem aqui."
                  : activeClients.length
                    ? "Adicione um projeto e informe o cliente, o valor de hora e a moeda."
                    : "Cadastre um cliente para criar seu primeiro projeto."
              }
              headingLevel={3}
              compact
            />
          ) : (
            <ul
              ref={projectList}
              className="directory-list"
              aria-label="Projetos cadastrados"
            >
              {projects.map((project) => (
                <li key={project.id} data-motion-id={project.id}>
                  <div className="directory-copy">
                    <h3>{project.name}</h3>
                    <p>{clientNames.get(project.clientId)}</p>
                  </div>
                  <span className="directory-rate">
                    {formatHourlyRate(
                      project.hourlyRateCents,
                      project.currency,
                    )}{" "}
                    <span>/ hora · {project.currency}</span>
                  </span>
                  <div className="directory-actions">
                    {!showArchived && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Editar"
                        aria-label={`Editar projeto ${project.name}`}
                        onClick={(event) => {
                          returnFocus.current = event.currentTarget;
                          setEditor({ kind: "project", id: project.id });
                        }}
                      >
                        <EchoIcon name="edit" size={20} />
                      </Button>
                    )}
                    <Button
                      variant={showArchived ? "outline" : "ghost"}
                      size="sm"
                      aria-label={`${showArchived ? "Restaurar" : "Arquivar"} projeto ${project.name}`}
                      onClick={(event) => {
                        returnFocus.current = event.currentTarget;
                        setArchiveTarget({
                          kind: "project",
                          id: project.id,
                          version: project.version,
                          name: project.name,
                          action: showArchived ? "restore" : "archive",
                        });
                      }}
                    >
                      {showArchived ? "Restaurar" : "Arquivar"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {editor?.kind === "client" && (
        <ClientForm
          returnFocus={returnFocus}
          client={data.clients.find((client) => client.id === editor.id)}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Cliente")}
        />
      )}
      {editor?.kind === "project" && (
        <ProjectForm
          returnFocus={returnFocus}
          clients={activeClients}
          project={data.projects.find((project) => project.id === editor.id)}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Projeto")}
        />
      )}
      {archiveTarget && (
        <ArchiveDialog
          target={archiveTarget}
          returnFocus={returnFocus}
          onClose={() => setArchiveTarget(null)}
        />
      )}
    </section>
  );
}
