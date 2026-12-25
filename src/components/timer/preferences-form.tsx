import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  hourlyRateInputValue,
  hourlyRateToCents,
} from "../../lib/directory-input";
import { timerQueryOptions } from "../../queries/timer";
import { saveTimerPreferences } from "../../server/functions/timer";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { FormField } from "../form-field";
import type { Preferences } from "../../lib/timer-input";

export function TimerPreferences() {
  const { data, isError } = useQuery(timerQueryOptions);
  return data ? (
    <PreferencesForm initial={data.preferences} />
  ) : (
    <section className="settings-section card" aria-busy={!isError}>
      <h2 className="section-title">Preferências de trabalho</h2>
      {isError ? (
        <p className="banner banner-error" role="alert">
          Não foi possível carregar preferências. Confira sua conexão.
        </p>
      ) : (
        <>
          <p className="visually-hidden">Carregando preferências…</p>
          <div className="skeleton" style={{ height: "3rem" }} />
          <div className="skeleton" style={{ height: "3rem" }} />
        </>
      )}
    </section>
  );
}

const currencyOptions = [
  { value: "BRL", label: "BRL · Real" },
  { value: "USD", label: "USD · Dólar americano" },
];

const formValues = (preferences: Preferences) => ({
  hourlyRate: hourlyRateInputValue(preferences.hourlyRateCents),
  currency: preferences.currency,
  timezone: preferences.timezone,
});
function PreferencesForm({ initial }: { initial: Preferences }) {
  const client = useQueryClient();
  const save = useServerFn(saveTimerPreferences);
  const mutation = useMutation({
    mutationFn: async (values: ReturnType<typeof formValues>) => {
      if (!navigator.onLine)
        throw new Error("Conecte-se para salvar as preferências.");
      await save({
        data: {
          hourlyRateCents: hourlyRateToCents(values.hourlyRate),
          currency: values.currency,
          timezone: values.timezone,
        },
      });
    },
    networkMode: "always",
    retry: false,
    onSuccess: async (_result, values) => {
      await client.invalidateQueries({ queryKey: timerQueryOptions.queryKey });
      form.reset(values);
    },
  });
  const form = useForm({
    defaultValues: formValues(initial),
    onSubmit: ({ value }) => mutation.mutateAsync(value),
  });
  const dirty = useSelector(form.store, (state) => state.isDirty);
  const draftRef = useUnsavedChanges(dirty);
  return (
    <section
      className="settings-section card"
      aria-labelledby="preferences-heading"
    >
      <div>
        <h2 id="preferences-heading" className="section-title">
          Preferências de trabalho
        </h2>
        <p className="section-description">
          Valor e moeda serão copiados para novos períodos livres. O histórico
          mantém seus valores.
        </p>
      </div>
      <form
        ref={draftRef}
        className="timer-preferences"
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit().catch(() => {});
        }}
      >
        <form.Field name="hourlyRate">
          {(field) => (
            <label className="field">
              Valor de hora padrão
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                inputMode="decimal"
                required
              />
            </label>
          )}
        </form.Field>
        <form.Field name="currency">
          {(field) => (
            <FormField label="Moeda padrão" id="preferences-currency">
              <Select
                id="preferences-currency"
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
        <form.Field name="timezone">
          {(field) => (
            <label className="field">
              Fuso horário
              <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                placeholder="America/Recife"
                required
              />
            </label>
          )}
        </form.Field>
        {mutation.error && (
          <p className="form-error" role="alert">
            {mutation.error.message}
          </p>
        )}
        {mutation.isSuccess && !dirty && (
          <p className="form-success" role="status">
            Preferências salvas.
          </p>
        )}
        <div className="form-actions">
          <Button
            type="submit"
            variant="outline"
            disabled={mutation.isPending || !dirty}
          >
            {mutation.isPending ? "Salvando…" : "Salvar preferências"}
          </Button>
        </div>
      </form>
    </section>
  );
}
