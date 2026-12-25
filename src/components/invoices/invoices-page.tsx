import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { Link } from "@tanstack/react-router";
import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { directoryQueryOptions } from "../../queries/directory";
import {
  invoicesQueryOptions,
  type SavedInvoice,
} from "../../queries/invoices";
import { settingsQueryOptions } from "../../queries/settings";
import { timerQueryOptions } from "../../queries/timer";
import { formatCents } from "../../lib/invoice-math";
import { duration } from "../../lib/timer-input";
import { displayDay, hoursDisplayFormatter } from "../../lib/hours-date";
import type {
  InvoiceIssueInput,
  InvoicePreviewInput,
} from "../../lib/invoice-input";
import { issueInvoice, previewInvoice } from "../../server/functions/invoices";
import { FormField } from "../form-field";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { InvoiceDetailDialog } from "./invoice-detail-dialog";

const currencyOptions = [
  { value: "BRL", label: "Real (BRL)" },
  { value: "USD", label: "Dólar (USD)" },
];
const languageOptions = [
  { value: "pt", label: "Português" },
  { value: "en", label: "English" },
];

type Form = {
  clientId: string;
  from: string;
  to: string;
  currency: "BRL" | "USD";
  exchangeRate: string;
  language: "pt" | "en";
  paymentMethodId: string;
  numberStart: string;
};

const initialForm: Form = {
  clientId: "",
  from: "",
  to: "",
  currency: "BRL",
  exchangeRate: "",
  language: "pt",
  paymentMethodId: "",
  numberStart: "1",
};

/** Fields that only matter when issuing, so they keep the preview on screen. */
const issueFields = ["paymentMethodId", "numberStart"];

function invalidRange({ clientId, from, to }: Form) {
  if (!clientId) return "Escolha um cliente cadastrado.";
  if (!from || !to) return "Informe a data inicial e a data final do período.";
  if (from > to)
    return "A data inicial deve ser anterior ou igual à data final.";
}

const recordCount = (quantity: number) =>
  quantity === 1 ? "1 registro" : `${quantity} registros`;
const includedCount = (quantity: number) =>
  `${recordCount(quantity)} ${quantity === 1 ? "incluído" : "incluídos"}`;

export function InvoicesPage() {
  const directory = useSuspenseQuery(directoryQueryOptions);
  const invoices = useSuspenseQuery(invoicesQueryOptions);
  const settings = useSuspenseQuery(settingsQueryOptions);
  const timer = useQuery(timerQueryOptions);
  const queryClient = useQueryClient();
  const [descriptions, setDescriptions] = useState<Record<number, string>>({});
  const [confirmIssueOpen, setConfirmIssueOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SavedInvoice | null>(
    null,
  );
  const preview = useMutation({
    mutationFn: (data: InvoicePreviewInput) => previewInvoice({ data }),
  });
  const emission = useMutation({
    mutationFn: (data: InvoiceIssueInput) => issueInvoice({ data }),
    onSuccess: async (issued) => {
      setConfirmIssueOpen(false);
      preview.reset();
      setDescriptions({});
      toast.success(`Fatura ${issued.number} emitida.`);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: invoicesQueryOptions.queryKey,
        }),
        queryClient.invalidateQueries({ queryKey: timerQueryOptions.queryKey }),
      ]);
    },
    onError: (error) =>
      toast.error("Não foi possível emitir a fatura", {
        description: error.message,
      }),
  });

  const form = useForm({
    defaultValues: initialForm,
    validators: { onSubmit: ({ value }) => invalidRange(value) },
    listeners: {
      onChange: ({ fieldApi }) => {
        emission.reset();
        if (!issueFields.includes(fieldApi.name)) preview.reset();
      },
    },
    onSubmit: ({ value }) =>
      preview.mutate({
        clientId: Number(value.clientId),
        from: value.from,
        to: value.to,
        currency: value.currency,
        exchangeRate: value.exchangeRate,
        language: value.language,
      }),
  });
  const values = useSelector(form.store, (state) => state.values);
  const formError = useSelector(form.store, (state) => state.errorMap.onSubmit);

  const clients = directory.data.clients.filter(
    (client) => client.archiveBatch === null,
  );
  const paymentMethods = settings.data.paymentMethods;
  const selectedPaymentMethod = paymentMethods.find(
    (method) => String(method.id) === values.paymentMethodId,
  );
  const timezone = timer.data?.preferences.timezone;
  const companyName = settings.data.company?.name;
  const selectedClientInvoices = invoices.data.filter(
    (invoice) => invoice.clientId === Number(values.clientId),
  );
  const latestNumber = selectedClientInvoices.reduce(
    (latest, invoice) => Math.max(latest, invoice.number),
    0,
  );
  const configuredNumber = Number(values.numberStart);
  const validConfiguredNumber =
    Number.isSafeInteger(configuredNumber) && configuredNumber > 0;
  const numberToIssue = latestNumber
    ? latestNumber + 1
    : validConfiguredNumber
      ? configuredNumber
      : "—";

  function emissionInput(result: NonNullable<typeof preview.data>) {
    return {
      clientId: result.clientId,
      from: result.from,
      to: result.to,
      currency: result.currency,
      exchangeRate: result.exchangeRate ?? "",
      language: result.language,
      paymentMethodId: Number(values.paymentMethodId),
      numberStart: latestNumber ? latestNumber + 1 : Number(values.numberStart),
      expectedTimezone: result.timezone,
      expectedTotalCents: result.totalCents,
      expectedLines: result.lines.map((line) => ({
        ...line,
        serviceDescription:
          descriptions[line.projectId] ?? line.serviceDescription,
      })),
    } satisfies InvoiceIssueInput;
  }

  function confirmEmission() {
    if (!result || !values.paymentMethodId) return;
    emission.mutate(emissionInput(result));
  }

  const result = preview.data;
  const formatDate = hoursDisplayFormatter(result?.timezone);
  const exchangeRateLabel = result?.exchangeRate
    ? `1 USD = ${result.exchangeRate} BRL`
    : null;

  return (
    <section className="invoices-page">
      <header className="page-header">
        <div>
          <h1>Faturas</h1>
          <p>
            Escolha o cliente e o período, confira a prévia e emita. A prévia
            não reserva numeração nem bloqueia horas.
          </p>
        </div>
      </header>

      <div className="invoice-layout">
        <form
          className="invoice-form card"
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <h2 className="section-title">Nova fatura</h2>
          <div className="invoice-form-grid">
            <form.Field name="clientId">
              {(field) => (
                <FormField label="Cliente" id="invoice-client">
                  <Select
                    id="invoice-client"
                    value={field.state.value}
                    options={clients.map((client) => ({
                      value: String(client.id),
                      label: client.name,
                    }))}
                    placeholder="Escolha um cliente"
                    onValueChange={(clientId) => {
                      field.handleChange(clientId);
                      form.setFieldValue("numberStart", "1");
                    }}
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="currency">
              {(field) => (
                <FormField label="Moeda da fatura" id="invoice-currency">
                  <Select
                    id="invoice-currency"
                    value={field.state.value}
                    options={currencyOptions}
                    onValueChange={(currency) =>
                      field.handleChange(currency as Form["currency"])
                    }
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="language">
              {(field) => (
                <FormField label="Idioma" id="invoice-language">
                  <Select
                    id="invoice-language"
                    value={field.state.value}
                    options={languageOptions}
                    onValueChange={(language) =>
                      field.handleChange(language as Form["language"])
                    }
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="from">
              {(field) => (
                <FormField label="De" id="invoice-from">
                  <Input
                    id="invoice-from"
                    type="date"
                    value={field.state.value}
                    max={values.to || undefined}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="to">
              {(field) => (
                <FormField label="Até" id="invoice-to">
                  <Input
                    id="invoice-to"
                    type="date"
                    value={field.state.value}
                    min={values.from || undefined}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="exchangeRate">
              {(field) => (
                <FormField label="Cotação" id="invoice-rate">
                  <Input
                    id="invoice-rate"
                    inputMode="decimal"
                    placeholder="1 USD = X BRL"
                    aria-describedby="invoice-rate-hint"
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                  <p id="invoice-rate-hint" className="field-hint">
                    Obrigatória apenas quando houver valores em outra moeda.
                  </p>
                </FormField>
              )}
            </form.Field>
            <form.Field name="paymentMethodId">
              {(field) => (
                <FormField label="Dados de pagamento" id="invoice-payment">
                  <Select
                    id="invoice-payment"
                    value={field.state.value}
                    options={paymentMethods.map((method) => ({
                      value: String(method.id),
                      label: method.label,
                    }))}
                    disabled={paymentMethods.length === 0}
                    placeholder={
                      paymentMethods.length
                        ? "Escolha um conjunto"
                        : "Nenhum conjunto cadastrado"
                    }
                    onValueChange={field.handleChange}
                  />
                </FormField>
              )}
            </form.Field>
            <form.Field name="numberStart">
              {(field) => (
                <FormField
                  label={
                    latestNumber
                      ? "Próximo número"
                      : "Número inicial da sequência"
                  }
                  id="invoice-number-start"
                >
                  <Input
                    id="invoice-number-start"
                    type="number"
                    min={1}
                    step={1}
                    required={!latestNumber}
                    aria-describedby="invoice-number-hint"
                    value={
                      latestNumber
                        ? String(latestNumber + 1)
                        : field.state.value
                    }
                    disabled={latestNumber > 0}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                  />
                  <p id="invoice-number-hint" className="field-hint">
                    {latestNumber
                      ? "A sequência considera faturas emitidas e canceladas."
                      : "Defina o próximo número após sua sequência externa, se houver."}
                  </p>
                </FormField>
              )}
            </form.Field>
          </div>

          {paymentMethods.length === 0 && (
            <p className="field-hint">
              Cadastre um conjunto de dados de pagamento em{" "}
              <Link to="/settings">Configurações</Link> para escolhê-lo aqui.
            </p>
          )}
          {selectedPaymentMethod && (
            <p className="invoice-payment-preview">
              {selectedPaymentMethod.instructions}
            </p>
          )}

          {formError && (
            <p role="alert" className="form-error">
              {formError}
            </p>
          )}
          {preview.isError && (
            <p role="alert" className="form-error">
              {preview.error.message}
            </p>
          )}

          <div className="invoice-actions">
            <Button type="submit" disabled={preview.isPending}>
              {preview.isPending ? "Conferindo…" : "Conferir prévia"}
            </Button>
            {timezone && (
              <span className="field-hint">
                Período interpretado no fuso {timezone}.
              </span>
            )}
          </div>
        </form>

        <div className="invoice-main">
          {!result && (
            <div className="invoice-placeholder card">
              <EmptyState
                icon="invoices"
                title="Nenhuma prévia ainda"
                description="Escolha o cliente e o período e use Conferir prévia para ver o que entra na fatura."
                compact
              />
            </div>
          )}
          {result && (
            <>
              <section
                className="invoice-preview card"
                aria-labelledby="invoice-preview-heading"
              >
                <div className="invoice-preview-heading">
                  <div>
                    <h2 id="invoice-preview-heading">Prévia</h2>
                    <p>
                      {result.clientName} · {displayDay(result.from)} a{" "}
                      {displayDay(result.to)}
                      {companyName && ` · emitida por ${companyName}`}
                      {` · Idioma: ${result.language === "en" ? "English" : "Português"}`}
                    </p>
                  </div>
                  <p className="invoice-preview-note">
                    Nenhum número reservado e nenhuma hora bloqueada
                    {exchangeRateLabel && ` · ${exchangeRateLabel}`}.
                  </p>
                </div>

                {result.lines.length === 0 ? (
                  <EmptyState
                    icon="invoices"
                    title="Nenhum registro elegível"
                    description="Confira o período e as exclusões abaixo. Nada será faturado enquanto não houver horas encerradas e inteiras no intervalo."
                    headingLevel={3}
                    compact
                  />
                ) : (
                  <div className="invoice-lines">
                    {result.lines.map((line) => (
                      <article className="invoice-line" key={line.projectId}>
                        <header className="invoice-line-heading">
                          <div>
                            <h3>{line.projectName}</h3>
                            <p>
                              {duration(line.hoursSeconds)} ·{" "}
                              {line.rateCents !== null && line.rateCurrency
                                ? `${formatCents(
                                    line.rateCents,
                                    line.rateCurrency,
                                  )} por hora`
                                : "Valores diferentes por registro"}
                            </p>
                          </div>
                          <strong className="invoice-line-amount">
                            {formatCents(line.subtotalCents, result.currency)}
                          </strong>
                        </header>
                        <p className="field-hint">
                          {includedCount(line.recordIds.length)}
                        </p>
                        <label
                          className="field invoice-line-description"
                          htmlFor={`invoice-description-${line.projectId}`}
                        >
                          Descrição do serviço
                          <Textarea
                            id={`invoice-description-${line.projectId}`}
                            className="textarea"
                            value={
                              descriptions[line.projectId] ??
                              line.serviceDescription
                            }
                            onChange={(event) =>
                              setDescriptions((current) => ({
                                ...current,
                                [line.projectId]: event.target.value,
                              }))
                            }
                          />
                        </label>
                      </article>
                    ))}
                  </div>
                )}

                <div className="invoice-total">
                  <span>{includedCount(result.includedCount)}</span>
                  <strong>
                    {formatCents(result.totalCents, result.currency)}
                  </strong>
                </div>
                <div className="invoice-actions">
                  <Button
                    type="button"
                    disabled={
                      !values.paymentMethodId ||
                      result.lines.length === 0 ||
                      emission.isPending ||
                      (!latestNumber && !validConfiguredNumber)
                    }
                    onClick={() => setConfirmIssueOpen(true)}
                  >
                    Emitir fatura
                  </Button>
                  {!values.paymentMethodId && (
                    <span className="field-hint">
                      Escolha os dados de pagamento para emitir.
                    </span>
                  )}
                </div>
              </section>

              <section
                className="invoice-exclusions card"
                aria-labelledby="invoice-exclusions-heading"
              >
                <h2 id="invoice-exclusions-heading">
                  Excluídos da prévia ({result.exclusions.length})
                </h2>
                {result.exclusions.length === 0 ? (
                  <p className="field-hint">
                    Todos os registros do período foram incluídos.
                  </p>
                ) : (
                  <ul>
                    {result.exclusions.map((exclusion) => (
                      <li key={`${exclusion.recordId}-${exclusion.reason}`}>
                        <div>
                          <strong>{exclusion.message}</strong>
                          <span>
                            {exclusion.description || "Trabalho sem descrição"}
                            {` · ${exclusion.projectName ?? "Sem projeto"}`}
                          </span>
                        </div>
                        <span className="invoice-exclusion-date">
                          {formatDate.format(exclusion.startedAt * 1000)}
                          {exclusion.endedAt !== null &&
                            ` até ${formatDate.format(exclusion.endedAt * 1000)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          <section
            className="invoice-history card"
            aria-labelledby="invoice-history-heading"
          >
            <h2 id="invoice-history-heading" className="section-title">
              Faturas emitidas
            </h2>
            {invoices.data.length === 0 ? (
              <EmptyState
                icon="invoices"
                title="Nenhuma fatura emitida"
                description="As faturas emitidas aparecerão aqui."
                headingLevel={3}
                compact
              />
            ) : (
              <ul className="invoice-history-list">
                {invoices.data.map((invoice) => (
                  <li key={invoice.id}>
                    <div>
                      <strong>
                        Fatura {invoice.number} ·{" "}
                        {invoice.clientSnapshot?.name ??
                          `Cliente #${invoice.clientId}`}
                      </strong>
                      <span>
                        {invoice.periodFrom && invoice.periodTo && (
                          <>
                            {displayDay(invoice.periodFrom)} a{" "}
                            {displayDay(invoice.periodTo)}
                          </>
                        )}
                      </span>
                    </div>
                    <strong className="tabular">
                      {formatCents(invoice.totalCents, invoice.currency)}
                    </strong>
                    <span
                      className={
                        invoice.cancelledAt
                          ? "badge badge-error"
                          : invoice.paidAt
                            ? "badge badge-sage"
                            : "badge"
                      }
                    >
                      {invoice.cancelledAt
                        ? "Cancelada"
                        : invoice.paidAt
                          ? "Paga"
                          : "Emitida"}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setSelectedInvoice(invoice)}
                    >
                      Ver fatura
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Dialog open={confirmIssueOpen} onOpenChange={setConfirmIssueOpen}>
        <DialogContent>
          <DialogTitle>Confirmar emissão da fatura?</DialogTitle>
          <DialogDescription>
            A emissão salva uma cópia dos dados e valores e bloqueia os
            registros incluídos. A fatura receberá o número {numberToIssue}.
          </DialogDescription>
          {result && (
            <div className="invoice-confirm-summary">
              <strong>{result.clientName}</strong>
              <span>
                {displayDay(result.from)} a {displayDay(result.to)} ·{" "}
                {recordCount(result.includedCount)}
              </span>
              <strong>{formatCents(result.totalCents, result.currency)}</strong>
              {companyName && <span>Emitida por {companyName}</span>}
              {selectedPaymentMethod && (
                <span>
                  {selectedPaymentMethod.label}:{" "}
                  {selectedPaymentMethod.instructions}
                </span>
              )}
            </div>
          )}
          {emission.isError && (
            <p role="alert" className="form-error">
              {emission.error.message} Confira a prévia novamente antes de
              tentar.
            </p>
          )}
          <div className="invoice-actions">
            <Button
              type="button"
              variant="secondary"
              disabled={emission.isPending}
              onClick={() => setConfirmIssueOpen(false)}
            >
              Voltar
            </Button>
            <Button
              type="button"
              disabled={
                emission.isPending ||
                !selectedPaymentMethod ||
                (!latestNumber && !validConfiguredNumber)
              }
              onClick={confirmEmission}
            >
              {emission.isPending ? "Emitindo…" : "Confirmar emissão"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <InvoiceDetailDialog
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </section>
  );
}
