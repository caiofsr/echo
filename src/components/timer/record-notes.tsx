import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as v from "valibot";
import { toast } from "sonner";
import { timerQueryOptions } from "../../queries/timer";
import { hoursDisplayFormatter } from "../../lib/hours-date";
import {
  NOTE_MAX_LENGTH,
  countCharacters,
  noteTextSchema,
  type TimeRecordNoteView,
} from "../../lib/notes-input";
import {
  createTimeRecordNote,
  deleteTimeRecordNote,
  updateTimeRecordNote,
} from "../../server/functions/notes";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

type Props = {
  recordId: number;
  notes: TimeRecordNoteView[];
  timezone: string | undefined;
  // Invoiced records keep their notes visible but cannot change them.
  editable: boolean;
};

type NoteAction =
  | { type: "create"; recordId: number; text: string }
  | { type: "update"; id: number; text: string }
  | { type: "remove"; id: number };

type NoteResult = { ok: boolean; message?: string };

function runNoteAction(action: NoteAction): Promise<NoteResult> {
  switch (action.type) {
    case "create":
      return createTimeRecordNote({
        data: { recordId: action.recordId, text: action.text },
      });
    case "update":
      return updateTimeRecordNote({
        data: { id: action.id, text: action.text },
      });
    case "remove":
      return deleteTimeRecordNote({ data: { id: action.id } });
  }
}

// Every note action shares the same offline guard, refresh and feedback.
function useNoteAction(onSaved?: () => void) {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: (action: NoteAction) => {
      if (!navigator.onLine)
        throw new Error("Conecte-se para salvar a anotação.");
      return runNoteAction(action);
    },
    onSuccess: async (result) => {
      if (result.ok) {
        onSaved?.();
      } else {
        toast.error(result.message ?? "Não foi possível salvar a anotação.");
      }
      await client.invalidateQueries({ queryKey: timerQueryOptions.queryKey });
    },
    onError: (error) =>
      toast.error(error.message || "Não foi possível salvar a anotação."),
  });
}

// Same rule as the server, so the message appears before a round trip.
const validateText = ({ value }: { value: string }) => {
  const result = v.safeParse(noteTextSchema, value);
  return result.success ? undefined : result.issues[0].message;
};

export function RecordNotes({ recordId, notes, timezone, editable }: Props) {
  const format = hoursDisplayFormatter(timezone);
  const [editingId, setEditingId] = useState<number | null>(null);

  return (
    <section className="record-notes" aria-label="Anotações do registro">
      {notes.length > 0 && (
        <ol className="record-notes-list">
          {notes.map((note) => (
            <li key={note.id} className="record-note">
              <time className="record-note-time tabular">
                {format.format(note.createdAt * 1000)}
              </time>
              {editable && editingId === note.id ? (
                <NoteEditor note={note} onDone={() => setEditingId(null)} />
              ) : (
                <>
                  <p
                    className="record-note-text"
                    data-empty={!note.text || undefined}
                  >
                    {note.text || "Anotação sem texto"}
                  </p>
                  {editable && (
                    <NoteRowActions
                      note={note}
                      onEdit={() => setEditingId(note.id)}
                    />
                  )}
                </>
              )}
            </li>
          ))}
        </ol>
      )}
      {notes.length === 0 && !editable && (
        <p className="record-notes-empty">Nenhuma anotação neste registro.</p>
      )}
      {editable && <NoteComposer recordId={recordId} />}
    </section>
  );
}

function NoteRowActions({
  note,
  onEdit,
}: {
  note: TimeRecordNoteView;
  onEdit: () => void;
}) {
  const remove = useNoteAction();
  return (
    <div className="record-note-actions">
      <Button type="button" size="sm" variant="ghost" onClick={onEdit}>
        Editar anotação
      </Button>
      <Button
        type="button"
        size="sm"
        variant="destructive"
        disabled={remove.isPending}
        onClick={() => remove.mutate({ type: "remove", id: note.id })}
      >
        Excluir anotação
      </Button>
    </div>
  );
}

function NoteComposer({ recordId }: { recordId: number }) {
  const save = useNoteAction();
  const form = useForm({
    defaultValues: { text: "" },
    onSubmit: async ({ value, formApi }) => {
      const result = await save
        .mutateAsync({ type: "create", recordId, text: value.text })
        .catch(() => null);
      if (result?.ok) formApi.reset();
    },
  });

  return (
    <form
      className="record-note-form"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="text" validators={{ onSubmit: validateText }}>
        {(field) => (
          <>
            <Textarea
              name="text"
              aria-label="Nova anotação"
              placeholder="O que você fez nesta sessão"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
            />
            <span className="record-note-count tabular" aria-live="polite">
              {countCharacters(field.state.value)}/{NOTE_MAX_LENGTH}
            </span>
            {field.state.meta.errors.length > 0 && (
              <p className="field-error" role="alert">
                {field.state.meta.errors.join(" ")}
              </p>
            )}
          </>
        )}
      </form.Field>
      <Button type="submit" size="sm" disabled={save.isPending}>
        Adicionar anotação
      </Button>
    </form>
  );
}

function NoteEditor({
  note,
  onDone,
}: {
  note: TimeRecordNoteView;
  onDone: () => void;
}) {
  const save = useNoteAction(onDone);
  const form = useForm({
    defaultValues: { text: note.text },
    onSubmit: async ({ value }) => {
      await save
        .mutateAsync({ type: "update", id: note.id, text: value.text })
        .catch(() => null);
    },
  });

  return (
    <form
      className="record-note-edit"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="text" validators={{ onSubmit: validateText }}>
        {(field) => (
          <>
            <Textarea
              name="text"
              aria-label="Texto da anotação"
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
            />
            <span className="record-note-count tabular" aria-live="polite">
              {countCharacters(field.state.value)}/{NOTE_MAX_LENGTH}
            </span>
            {field.state.meta.errors.length > 0 && (
              <p className="field-error" role="alert">
                {field.state.meta.errors.join(" ")}
              </p>
            )}
          </>
        )}
      </form.Field>
      <div className="record-note-actions">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Salvar anotação
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
