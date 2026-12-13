import { useEffect, useState } from "react";
import { useCreateStore, useSelector } from "@tanstack/react-store";
import { useForm } from "@tanstack/react-form";
import { authClient, ECHO_LOGIN_EMAIL } from "../../lib/auth-client";
import { EchoIcon } from "../ui/icons";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Banner } from "../ui/banner";
import { useOnline } from "../../hooks/use-online";

const clock = () => Date.now();

type LoginProblem =
  | { kind: "password"; message: string }
  | { kind: "limit"; until: number | null }
  | { kind: "connection"; message: string };

export function LoginForm({
  onSuccess,
  expired = false,
}: {
  onSuccess: () => void | Promise<void>;
  expired?: boolean;
}) {
  const { refetch } = authClient.useSession();
  const store = useCreateStore({ visible: false });
  const visible = useSelector(store, (state) => state.visible);
  const online = useOnline();
  const [problem, setProblem] = useState<LoginProblem | null>(null);
  const [now, setNow] = useState(clock);
  const waiting =
    problem?.kind === "limit" && problem.until !== null && problem.until > now;
  useEffect(() => {
    if (!waiting) return;
    const id = window.setInterval(() => setNow(clock()), 1000);
    return () => window.clearInterval(id);
  }, [waiting]);
  const form = useForm({
    defaultValues: { password: "" },
    onSubmit: async ({ value }) => {
      let retryAfter: string | null = null;
      const result = await authClient.signIn
        .email(
          { email: ECHO_LOGIN_EMAIL, password: value.password },
          {
            // Settle the native session before the router reads its new state.
            onSuccess: () => refetch(),
            onError: ({ response }) => {
              retryAfter = response.headers.get("X-Retry-After");
            },
          },
        )
        .catch(() => null);
      if (!result) {
        setProblem({
          kind: "connection",
          message:
            "Não foi possível conectar. Confira sua conexão e tente novamente.",
        });
        return;
      }
      if (result.error) {
        if (result.error.status === 429) {
          const seconds = Number(retryAfter);
          setNow(clock());
          setProblem({
            kind: "limit",
            until:
              Number.isFinite(seconds) && seconds > 0
                ? clock() + seconds * 1000
                : null,
          });
        } else
          setProblem({
            kind: "password",
            message: "Senha incorreta. Confira e tente novamente.",
          });
        return;
      }
      form.reset();
      try {
        await onSuccess();
      } catch {
        setProblem({
          kind: "connection",
          message:
            "Não foi possível conectar. Confira sua conexão e tente novamente.",
        });
      }
    },
  });
  const passwordError = problem?.kind === "password" ? problem.message : null;
  const remaining =
    problem?.kind === "limit" && problem.until !== null
      ? Math.max(0, Math.ceil((problem.until - now) / 1000))
      : null;
  return (
    <div className="login-form">
      <div className="login-intro">
        <h1>{expired ? "Entre novamente" : "Seu trabalho, no seu ritmo."}</h1>
        <p>
          {expired
            ? "Sua sessão expirou. O que você estava editando continua nesta aba enquanto ela permanecer aberta."
            : "Entre com sua senha para acessar o Echo."}
        </p>
      </div>
      {!online && (
        <Banner
          tone="warning"
          title="Sem conexão"
          description="Confira sua internet para entrar."
        />
      )}
      {problem?.kind === "limit" && (waiting || problem.until === null) && (
        <Banner
          tone="warning"
          role="alert"
          title="Muitas tentativas."
          description={
            remaining !== null
              ? `Tente novamente em ${remaining} segundos.`
              : "Tente novamente em breve."
          }
        />
      )}
      {problem?.kind === "connection" && online && (
        <Banner tone="error" role="alert" title={problem.message} />
      )}
      <form
        className="login-fields"
        onSubmit={(event) => {
          event.preventDefault();
          setProblem(null);
          void form.handleSubmit();
        }}
      >
        <form.Field name="password">
          {(field) => (
            <div className="field">
              <label htmlFor="password">Senha pessoal</label>
              <div className="password-field">
                <Input
                  id="password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  autoFocus
                  required
                  maxLength={1024}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "login-error" : undefined}
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="password-toggle"
                  aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={visible}
                  onClick={() =>
                    store.setState((state) => ({
                      ...state,
                      visible: !state.visible,
                    }))
                  }
                >
                  <EchoIcon name={visible ? "hide" : "show"} size={22} />
                </Button>
              </div>
              {passwordError && (
                <p id="login-error" className="field-error" role="alert">
                  {passwordError}
                </p>
              )}
            </div>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(pending) => (
            <Button
              type="submit"
              className="button-block login-submit"
              disabled={pending || waiting || !online}
              aria-busy={pending || undefined}
            >
              {pending ? (
                <>
                  <EchoIcon name="loading" className="spin" size={18} />
                  Entrando…
                </>
              ) : (
                "Entrar"
              )}
            </Button>
          )}
        </form.Subscribe>
      </form>
      {!expired && (
        <p className="login-footnote">
          Esqueceu a senha? Redefina pelo servidor do Echo.
        </p>
      )}
    </div>
  );
}
