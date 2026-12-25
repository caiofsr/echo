import {
  useState,
  type ReactNode,
  type RefCallback,
  type RefObject,
} from "react";
import { focusFirstInvalid } from "../lib/focus-invalid";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";

const changedElsewhere = /alterad[ao] em outra sessão/;

/** A create or edit form in a dialog: draft protection, conflicts and errors. */
export function EntityDialog({
  title,
  description,
  dirty,
  pending,
  error,
  onCancel,
  onSubmit,
  draftRef,
  children,
  returnFocus,
  onRefresh,
}: {
  returnFocus: RefObject<HTMLElement | null>;
  /** Loads the saved version after a conflict, keeping what was typed. */
  onRefresh?: () => Promise<void>;
  title: string;
  description: string;
  dirty: boolean;
  pending: boolean;
  error: Error | null;
  onCancel: () => void;
  onSubmit: () => Promise<void>;
  draftRef: RefCallback<HTMLElement>;
  children: ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [refreshed, setRefreshed] = useState(false);
  function close() {
    if (
      pending ||
      refreshing ||
      (dirty && !window.confirm("Descartar as alterações não salvas?"))
    )
      return;
    onCancel();
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent finalFocus={returnFocus}>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <form
          className="dialog-form"
          noValidate
          aria-label={title}
          ref={draftRef}
          onSubmit={async (event) => {
            event.preventDefault();
            const element = event.currentTarget;
            await onSubmit();
            focusFirstInvalid(element);
          }}
        >
          <fieldset className="dialog-fields" disabled={pending || refreshing}>
            {children}
          </fieldset>
          {error && (
            <p className="form-error" role="alert">
              {error.message ||
                "Não foi possível salvar. Confira sua conexão e tente novamente."}
            </p>
          )}
          {refreshError && (
            <p className="form-error" role="alert">
              {refreshError}
            </p>
          )}
          {refreshed && (
            <p role="status">
              Dados atualizados. Confira suas alterações antes de salvar
              novamente.
            </p>
          )}
          {onRefresh && error && changedElsewhere.test(error.message) && (
            <Button
              type="button"
              variant="outline"
              disabled={refreshing}
              onClick={async () => {
                setRefreshing(true);
                setRefreshError("");
                try {
                  await onRefresh();
                  setRefreshed(true);
                } catch {
                  setRefreshError(
                    "Não foi possível atualizar. Confira sua conexão e tente novamente.",
                  );
                } finally {
                  setRefreshing(false);
                }
              }}
            >
              {refreshing ? "Atualizando…" : "Atualizar dados"}
            </Button>
          )}
          <div className="form-actions">
            <Button type="submit" disabled={pending || refreshing}>
              {pending ? "Salvando…" : "Salvar"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={pending || refreshing}
              onClick={close}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
