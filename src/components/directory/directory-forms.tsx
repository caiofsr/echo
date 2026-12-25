import { useState, type RefObject } from "react";
import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { EntityDialog } from "../entity-dialog";
import { FormField, fieldErrorId } from "../form-field";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import {
  directoryQueryOptions,
  type Client,
  type Project,
} from "../../queries/directory";
import { saveClient, saveProject } from "../../server/functions/directory";
import {
  hourlyRateToCents,
  hourlyRateInputValue,
  type ClientInput,
  type ProjectInput,
} from "../../lib/directory-input";

const currencyOptions = [
  { value: "BRL", label: "BRL · Real" },
  { value: "USD", label: "USD · Dólar americano" },
];

type Callbacks = {
  onCancel: () => void;
  onSaved: () => void;
  returnFocus: RefObject<HTMLElement | null>;
};

export function ClientForm({
  client,
  onCancel,
  onSaved,
  returnFocus,
}: Callbacks & { client?: Client }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveClient);
  const [version, setVersion] = useState(client?.version);
  const mutation = useMutation({
    mutationFn: (data: ClientInput) => save({ data }),
    onSuccess: (saved) => {
      queryClient.setQueryData(directoryQueryOptions.queryKey, (current) =>
        current
          ? {
              ...current,
              clients: [
                ...current.clients.filter((item) => item.id !== saved.id),
                saved,
              ].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
            }
          : current,
      );
      onSaved();
      void queryClient.invalidateQueries({
        queryKey: directoryQueryOptions.queryKey,
      });
    },
  });
  const form = useForm({
    defaultValues: {
      name: client?.name ?? "",
      legalName: client?.legalName ?? "",
      taxId: client?.taxId ?? "",
      address: client?.address ?? "",
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync({ ...value, id: client?.id, version });
      } catch {
        /* The mutation error is shown in the dialog. */
      }
    },
  });
  const dirty = useSelector(form.store, (state) => state.isDirty);
  const draftRef = useUnsavedChanges(dirty);
  return (
    <EntityDialog
      returnFocus={returnFocus}
      onRefresh={async () => {
        const fresh = await queryClient.fetchQuery({
          ...directoryQueryOptions,
          staleTime: 0,
        });
        const current = fresh.clients.find((item) => item.id === client?.id);
        if (!current) throw new Error("Cliente não encontrado.");
        for (const name of ["name", "legalName", "taxId", "address"] as const) {
          if (!form.getFieldMeta(name)?.isDirty)
            form.setFieldValue(name, current[name] ?? "");
        }
        setVersion(current.version);
        mutation.reset();
      }}
      title={client ? "Editar cliente" : "Novo cliente"}
      description="O nome de exibição é obrigatório. Os dados para fatura são opcionais."
      dirty={dirty}
      pending={mutation.isPending}
      error={mutation.error}
      onCancel={onCancel}
      onSubmit={() => form.handleSubmit()}
      draftRef={draftRef}
    >
      {(
        [
          { name: "name", label: "Nome de exibição", required: true },
          {
            name: "legalName",
            label: "Nome legal do destinatário",
            required: false,
          },
          { name: "taxId", label: "Identificação fiscal", required: false },
          { name: "address", label: "Endereço", required: false },
        ] as const
      ).map(({ name, label, required }) => (
        <form.Field
          key={name}
          name={name}
          validators={{
            onSubmit: ({ value }) =>
              required && !value.trim()
                ? "Informe o nome de exibição do cliente."
                : undefined,
          }}
        >
          {(field) => (
            <FormField
              label={label}
              id={`client-${name}`}
              required={required}
              error={field.state.meta.errors.join(" ")}
            >
              {name === "address" ? (
                <Textarea
                  id={`client-${name}`}
                  name={name}
                  rows={3}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              ) : (
                <Input
                  id={`client-${name}`}
                  name={name}
                  autoFocus={name === "name"}
                  required={required}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={field.state.meta.errors.length > 0}
                  aria-describedby={
                    field.state.meta.errors.length
                      ? `client-${name}-error`
                      : undefined
                  }
                />
              )}
            </FormField>
          )}
        </form.Field>
      ))}
    </EntityDialog>
  );
}

export function ProjectForm({
  project,
  clients,
  onCancel,
  onSaved,
  returnFocus,
}: Callbacks & { project?: Project; clients: Client[] }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveProject);
  const [version, setVersion] = useState(project?.version);
  const mutation = useMutation({
    mutationFn: (data: ProjectInput) => save({ data }),
    onSuccess: (saved) => {
      queryClient.setQueryData(directoryQueryOptions.queryKey, (current) =>
        current
          ? {
              ...current,
              projects: [
                ...current.projects.filter((item) => item.id !== saved.id),
                saved,
              ].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
            }
          : current,
      );
      onSaved();
      void queryClient.invalidateQueries({
        queryKey: directoryQueryOptions.queryKey,
      });
    },
  });
  const form = useForm({
    defaultValues: {
      name: project?.name ?? "",
      clientId: project ? String(project.clientId) : "",
      hourlyRate: project ? hourlyRateInputValue(project.hourlyRateCents) : "",
      currency: project?.currency ?? "BRL",
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync({
          ...value,
          id: project?.id,
          version,
          clientId: Number(value.clientId),
        });
      } catch {
        /* The mutation error is shown in the dialog. */
      }
    },
  });
  const dirty = useSelector(form.store, (state) => state.isDirty);
  const draftRef = useUnsavedChanges(dirty);
  return (
    <EntityDialog
      returnFocus={returnFocus}
      onRefresh={async () => {
        const fresh = await queryClient.fetchQuery({
          ...directoryQueryOptions,
          staleTime: 0,
        });
        const current = fresh.projects.find((item) => item.id === project?.id);
        if (!current) throw new Error("Projeto não encontrado.");
        const values = {
          name: current.name,
          clientId: String(current.clientId),
          hourlyRate: hourlyRateInputValue(current.hourlyRateCents),
          currency: current.currency,
        };
        for (const name of ["name", "clientId", "hourlyRate"] as const) {
          if (!form.getFieldMeta(name)?.isDirty)
            form.setFieldValue(name, values[name]);
        }
        if (!form.getFieldMeta("currency")?.isDirty)
          form.setFieldValue("currency", values.currency);
        setVersion(current.version);
        mutation.reset();
      }}
      title={project ? "Editar projeto" : "Novo projeto"}
      description="Vincule o projeto a um cliente e defina o valor de hora e a moeda de origem."
      dirty={dirty}
      pending={mutation.isPending}
      error={mutation.error}
      onCancel={onCancel}
      onSubmit={() => form.handleSubmit()}
      draftRef={draftRef}
    >
      <form.Field
        name="name"
        validators={{
          onSubmit: ({ value }) =>
            value.trim() ? undefined : "Informe o nome do projeto.",
        }}
      >
        {(field) => (
          <FormField
            label="Nome do projeto"
            id="project-name"
            required
            error={field.state.meta.errors.join(" ")}
          >
            <Input
              id="project-name"
              name="name"
              autoFocus
              required
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
              aria-describedby={
                field.state.meta.errors.length
                  ? "project-name-error"
                  : undefined
              }
            />
          </FormField>
        )}
      </form.Field>
      <form.Field
        name="clientId"
        validators={{
          onSubmit: ({ value }) => (value ? undefined : "Escolha um cliente."),
        }}
      >
        {(field) => (
          <FormField
            label="Cliente"
            id="project-client"
            required
            error={field.state.meta.errors.join(" ")}
          >
            <Select
              id="project-client"
              name="clientId"
              required
              placeholder="Selecione um cliente"
              value={field.state.value}
              options={clients.map((client) => ({
                value: String(client.id),
                label: client.name,
              }))}
              onValueChange={field.handleChange}
              invalid={field.state.meta.errors.length > 0}
              describedBy={
                field.state.meta.errors.length
                  ? fieldErrorId("project-client")
                  : undefined
              }
            />
          </FormField>
        )}
      </form.Field>
      <div className="settings-form-grid">
        <form.Field
          name="hourlyRate"
          validators={{
            onSubmit: ({ value }) => {
              try {
                hourlyRateToCents(value);
              } catch (error) {
                return error instanceof Error
                  ? error.message
                  : "Informe o valor de hora.";
              }
            },
          }}
        >
          {(field) => (
            <FormField
              label="Valor de hora"
              id="project-rate"
              required
              error={field.state.meta.errors.join(" ")}
            >
              <Input
                id="project-rate"
                name="hourlyRate"
                inputMode="decimal"
                required
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={field.state.meta.errors.length > 0}
                aria-describedby={
                  field.state.meta.errors.length
                    ? "project-rate-hint project-rate-error"
                    : "project-rate-hint"
                }
              />
              <p id="project-rate-hint" className="field-hint">
                Ex.: 120,35. Você também pode usar ponto decimal.
              </p>
            </FormField>
          )}
        </form.Field>
        <form.Field name="currency">
          {(field) => (
            <FormField label="Moeda de origem" id="project-currency" required>
              <Select
                id="project-currency"
                name="currency"
                required
                value={field.state.value}
                options={currencyOptions}
                onValueChange={(currency) => {
                  if (currency === "BRL" || currency === "USD")
                    field.handleChange(currency);
                }}
              />
            </FormField>
          )}
        </form.Field>
      </div>
    </EntityDialog>
  );
}
