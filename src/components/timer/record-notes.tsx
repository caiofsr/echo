import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { timerQueryOptions } from "../../queries/timer";
import { hoursDisplayFormatter } from "../../lib/hours-date";
import {
  createTimeRecordNote,
  deleteTimeRecordNote,
  updateTimeRecordNote,
} from "../../server/functions/notes";
import type { TimeRecordNoteView } from "../../server/timer";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

type Props = {
  recordId: number;
  notes: TimeRecordNoteView[];
  timezone: string | undefined;
  // Invoiced records keep their notes visible but cannot change them.
  editable: boolean;
};

const NOTE_MAX_LENGTH = 500;

export function RecordNotes({ recordId, notes, timezone, editable }: Props) {
  const client = useQueryClient();
  const format = hoursDisplayFormatter(timezone);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(
    null,
  );

  const refresh = () =>
    client.invalidateQueries({ queryKey: timerQueryOptions.queryKey });

  const run = useMutation({
    retry: false,
    networkMode: "always",
    mutationFn: async (
      action: () => Promise<{ ok: boolean; message?: string }>,
    ) => {
      if (!navigator.onLine)
        throw new Error("Conecte-se para salvar a anotação.");
      return action();
    },
    onSuccess: async (result) => {
      if (!result.ok) {
        toast.error(result.message ?? "Não foi possível salvar a anotação.");
      } else {
        setDraft("");
        setEditing(null);
      }
      await refresh();
    },
    onError: (error) =>
      toast.error(error.message || "Não foi possível salvar a anotação."),
  });

  return (
    <section className="record-notes" aria-label="Anotações do registro">
      {notes.length > 0 && (
        <ol className="record-notes-list">
          {notes.map((note) => (
            <li key={note.id} className="record-note">
              <time className="record-note-time tabular">
                {format.format(note.createdAt * 1000)}
              </time>
              {editing?.id === note.id ? (
                <div className="record-note-edit">
                  <Textarea
                    aria-label="Texto da anotação"
                    maxLength={NOTE_MAX_LENGTH}
                    value={editing.text}
                    onChange={(event) =>
                      setEditing({ id: note.id, text: event.target.value })
                    }
                  />
                  <div className="record-note-actions">
                    <Button
                      type="button"
                      size="sm"
                      disabled={run.isPending}
                      onClick={() =>
                        run.mutate(() =>
                          updateTimeRecordNote({
                            data: { id: note.id, text: editing.text },
                          }),
                        )
                      }
                    >
                      Salvar anotação
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(null)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p
                    className="record-note-text"
                    data-empty={!note.text || undefined}
                  >
                    {note.text || "Anotação sem texto"}
                  </p>
                  {editable && (
                    <div className="record-note-actions">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEditing({ id: note.id, text: note.text })
                        }
                      >
                        Editar anotação
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={run.isPending}
                        onClick={() =>
                          run.mutate(() =>
                            deleteTimeRecordNote({ data: { id: note.id } }),
                          )
                        }
                      >
                        Excluir anotação
                      </Button>
                    </div>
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
      {editable && (
        <form
          className="record-note-form"
          onSubmit={(event) => {
            event.preventDefault();
            run.mutate(() =>
              createTimeRecordNote({ data: { recordId, text: draft } }),
            );
          }}
        >
          <Textarea
            aria-label="Nova anotação"
            placeholder="O que você fez nesta sessão"
            maxLength={NOTE_MAX_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" size="sm" disabled={run.isPending}>
            Adicionar anotação
          </Button>
        </form>
      )}
    </section>
  );
}
