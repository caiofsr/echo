import { useTimerControl } from "../../hooks/use-timer-control";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { duration } from "../../lib/timer-input";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

/** A count past this many seconds is probably a timer left on by mistake. */
const LONG_COUNT_SECONDS = 24 * 3600;

export function GlobalTimer() {
  const { query, mutation } = useTimerControl();
  useEffect(() => {
    if (query.isError)
      toast.error("Não foi possível atualizar o cronômetro", {
        id: "timer-connection",
        description: "Confira sua conexão. A contagem em andamento continua.",
        duration: 8000,
      });
    else toast.dismiss("timer-connection");
  }, [query.isError]);
  const data = query.data;
  const active = data?.active ?? null;
  const elapsed = data && active ? data.serverNow - active.startedAt : 0;
  const long = Boolean(active) && elapsed >= LONG_COUNT_SECONDS;
  const busy = !data || mutation.isPending || query.isError;
  const last = data && !active && data.canResume ? data.lastTimedRecord : null;
  const state = query.isError
    ? "error"
    : active
      ? long
        ? "long"
        : "running"
      : "stopped";
  const title = active
    ? (active.taskTitle ?? active.description ?? "Trabalho livre")
    : null;
  const meta = active
    ? [active.projectName ?? "Sem projeto", active.clientName]
        .filter(Boolean)
        .join(" · ")
    : null;

  const resumeLabel = last?.taskId
    ? "Retomar último"
    : "Retomar trabalho livre";
  const resume = last && (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="sm"
            disabled={busy}
            aria-label={resumeLabel}
            onClick={() => mutation.mutate({ action: "resume" })}
          >
            <span className="desktop-only">{resumeLabel}</span>
            <span className="mobile-only">Retomar</span>
          </Button>
        }
      />
      <TooltipContent>
        {last.taskTitle ?? last.description ?? "Trabalho livre"} ·{" "}
        {last.projectName ?? "Sem projeto"}
      </TooltipContent>
    </Tooltip>
  );

  return (
    <section
      className="global-timer"
      data-state={state}
      aria-label="Cronômetro global"
    >
      <div className="timer-copy">
        {state === "error" ? (
          <>
            <p className="caption desktop-only">Cronômetro</p>
            <p className="timer-title timer-error">
              Não foi possível atualizar o cronômetro
            </p>
            <p className="timer-meta desktop-only">
              Confira sua conexão. A contagem em andamento continua.
            </p>
          </>
        ) : active ? (
          <>
            <p className="timer-status desktop-only">
              <span className="timer-dot" aria-hidden="true" />
              {long
                ? `Em andamento há ${Math.floor(elapsed / 86400) >= 2 ? `${Math.floor(elapsed / 86400)} dias` : "mais de 24 h"}`
                : active.taskId
                  ? "Em andamento"
                  : "Trabalho livre em andamento"}
            </p>
            <p className="timer-title">{title}</p>
            {meta && <p className="timer-meta desktop-only">{meta}</p>}
          </>
        ) : (
          <>
            <p className="caption desktop-only">Cronômetro</p>
            <p className="timer-title mobile-only">Cronômetro parado</p>
            {last && (
              <p className="timer-meta mobile-only">
                Último: {last.taskTitle ?? last.description ?? "Trabalho livre"}
              </p>
            )}
          </>
        )}
      </div>
      <div className="timer-row">
        <span className="timer-live">
          {active && <span className="timer-dot mobile-only" />}
          <TimerDigits
            key={query.dataUpdatedAt}
            initial={data ? elapsed : null}
            running={Boolean(active)}
          />
        </span>
        <div className="timer-controls">
          {active ? (
            <Button
              size="sm"
              disabled={busy}
              onClick={() => mutation.mutate({ action: "stop" })}
            >
              Parar
            </Button>
          ) : (
            <>
              {resume}
              <Button
                size="sm"
                variant={last ? "outline" : "default"}
                disabled={busy}
                onClick={() => mutation.mutate({ action: "start" })}
              >
                Iniciar
              </Button>
            </>
          )}
        </div>
      </div>
      {long && (
        <p className="timer-note desktop-only">
          Esqueceu ligado? Pare e ajuste o registro em Horas.
        </p>
      )}
    </section>
  );
}

function TimerDigits({
  initial,
  running,
}: {
  initial: number | null;
  running: boolean;
}) {
  const [baseline] = useState(() => performance.now());
  const [tick, setTick] = useState(baseline);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick(performance.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return (
    <span className="timer-digits" aria-label="Tempo em andamento">
      {initial === null
        ? "—:—:—"
        : duration(initial + (running ? (tick - baseline) / 1000 : 0))}
    </span>
  );
}
