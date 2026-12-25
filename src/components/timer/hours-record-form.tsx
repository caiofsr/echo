import { useId, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import {
  hoursDateFormatter,
  hoursDisplayFormatter,
  hoursTimestamp,
} from "../../lib/hours-date";
import type { TimeRecordInput } from "../../lib/hours-input";
import type { Task } from "../../queries/board";
import type { Directory } from "../../queries/directory";
import { timerQueryOptions, type HoursRecord } from "../../queries/timer";
import { saveHoursRecord } from "../../server/functions/timer";
import { FormField } from "../form-field";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select } from "../ui/select";

type Props = {
  record?: HoursRecord;
  timezone: string;
  directory: Directory;
  tasks: Task[];
  onClose: () => void;
};

export function HoursRecordForm({
  record,
  timezone,
  directory,
  tasks,
  onClose,
}: Props) {
  const id = useId();
  const client = useQueryClient();
  const [formTimezone] = useState(timezone);
  const localDate = hoursDateFormatter(formTimezone);
  const format = hoursDisplayFormatter(formTimezone);
  // The record as it was opened: the timer query refreshes it every few seconds.
  const [initial] = useState(() => record);
  const [defaultValues] = useState(() => ({
    description: record?.description ?? "",
    start: record ? localDate(record.startedAt) : "",
    end: record?.endedAt != null ? localDate(record.endedAt) : "",
    task: record?.taskId?.toString() ?? "",
    project: record?.projectId?.toString() ?? "",
    client: record?.clientId?.toString() ?? "",
  }));
  const [error, setError] = useState("");

  const save = useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: (data: TimeRecordInput) => {
      if (!navigator.onLine)
        throw new Error("Conecte-se para salvar o registro.");
      return saveHoursRecord({ data });
    },
    onSuccess: (result) => {
      if (result.ok) toast.success(result.message);
      return client.invalidateQueries({ queryKey: timerQueryOptions.queryKey });
    },
    onError: (error) =>
      setError(error.message || "Não foi possível salvar o registro."),
  });

  const form = useForm({
    defaultValues,
    listeners: { onChange: () => setError("") },
    onSubmit: ({ value }) => {
      const startedAt = hoursTimestamp(
        value.start,
        localDate,
        initial?.startedAt,
      );
      const endedAt = hoursTimestamp(
        value.end,
        localDate,
        initial?.endedAt ?? undefined,
      );
      if (startedAt === null || endedAt === null) {
        setError("Informe horários válidos para o fuso selecionado.");
        return;
      }
      setError("");
      const fields = {
        startedAt,
        endedAt,
        description: value.description,
        projectId: value.project ? Number(value.project) : null,
        taskId: value.task ? Number(value.task) : null,
        clientId: value.client ? Number(value.client) : null,
      };
      save.mutate(
        initial
          ? { ...fields, id: initial.id, version: initial.version }
          : fields,
        {
          onSuccess: (result) => {
            if (result.ok) {
              onClose();
              return;
            }
            const conflict = "conflict" in result ? result.conflict : undefined;
            if (!conflict) {
              setError(result.message);
              return;
            }
            const name = conflict.description || `Registro #${conflict.id}`;
            const start = format.format(conflict.startedAt * 1000);
            const end =
              conflict.endedAt === null
                ? "(em andamento)"
                : `até ${format.format(conflict.endedAt * 1000)}`;
            setError(`${result.message} ${name}, de ${start} ${end}.`);
          },
        },
      );
    },
  });
  const dirty = useSelector(form.store, (state) => !state.isDefaultValue);
  const linkedProject = useSelector(form.store, (state) =>
    Boolean(state.values.project),
  );
  const draftRef = useUnsavedChanges(dirty);

  /** A project always brings its own client. */
  function chooseProject(projectId: string) {
    const project = directory.projects.find(
      ({ id }) => String(id) === projectId,
    );
    form.setFieldValue("project", projectId);
    form.setFieldValue("client", project ? String(project.clientId) : "");
  }

  return (
    <form
      ref={draftRef}
      className="settings-form hours-form"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset
        className="hours-fieldset settings-form-grid"
        disabled={save.isPending}
      >
        <form.Field name="description">
          {(field) => (
            <FormField
              label="Descrição"
              id={`${id}-description`}
              className="field settings-form-wide"
            >
              <Input
                id={`${id}-description`}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="start">
          {(field) => (
            <FormField label="Início" id={`${id}-start`}>
              <Input
                id={`${id}-start`}
                type="datetime-local"
                step={1}
                required
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="end">
          {(field) => (
            <FormField label="Fim" id={`${id}-end`}>
              <Input
                id={`${id}-end`}
                type="datetime-local"
                step={1}
                required
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="client">
          {(field) => (
            <FormField label="Cliente" id={`${id}-client`}>
              <Select
                id={`${id}-client`}
                value={field.state.value}
                disabled={linkedProject}
                options={[
                  { value: "", label: "Sem cliente" },
                  ...directory.clients.map((item) => ({
                    value: String(item.id),
                    label: item.name,
                  })),
                ]}
                onValueChange={field.handleChange}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="project">
          {(field) => (
            <FormField label="Projeto" id={`${id}-project`}>
              <Select
                id={`${id}-project`}
                value={field.state.value}
                options={[
                  { value: "", label: "Sem projeto" },
                  ...directory.projects.map((item) => ({
                    value: String(item.id),
                    label: item.name,
                  })),
                ]}
                onValueChange={chooseProject}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="task">
          {(field) => (
            <FormField
              label="Tarefa"
              id={`${id}-task`}
              className="field settings-form-wide"
            >
              <Select
                id={`${id}-task`}
                value={field.state.value}
                options={[
                  { value: "", label: "Sem tarefa" },
                  ...tasks.map((item) => ({
                    value: String(item.id),
                    label: item.title,
                  })),
                ]}
                onValueChange={(taskId) => {
                  field.handleChange(taskId);
                  const projectId = tasks.find(
                    (task) => String(task.id) === taskId,
                  )?.projectId;
                  if (projectId && !linkedProject)
                    chooseProject(String(projectId));
                }}
              />
            </FormField>
          )}
        </form.Field>
      </fieldset>
      <p className="field-hint">
        Horários em {formTimezone}.
        {record && " O valor de hora e a moeda são preservados."}
      </p>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <Button
          type="button"
          variant="outline"
          disabled={save.isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending
            ? "Salvando…"
            : record
              ? "Salvar alterações"
              : "Salvar registro"}
        </Button>
      </div>
    </form>
  );
}
