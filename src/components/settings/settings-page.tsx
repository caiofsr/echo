import { TimerPreferences } from "../timer/preferences-form";
import { useState } from "react";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";
import { useSelector } from "@tanstack/react-store";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { EmptyState } from "../ui/empty-state";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { FormField, fieldErrorId } from "../form-field";
import { EchoIcon } from "../ui/icons";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import { settingsQueryOptions } from "../../queries/settings";
import {
  createPaymentMethod,
  saveCompanySettings,
  updatePaymentMethod,
} from "../../server/functions/settings";
import type {
  Company,
  CompanyInput,
  PaymentMethodInput,
  SavedPaymentMethod,
} from "../../lib/settings-types";

function companyValues(company: Company | null): CompanyInput {
  return {
    name: company?.name ?? "",
    taxId: company?.taxId ?? "",
    address: company?.address ?? "",
    phone: company?.phone ?? "",
  };
}

export function SettingsPage() {
  const { data } = useSuspenseQuery(settingsQueryOptions);
  const [addingPaymentMethod, setAddingPaymentMethod] = useState(false);
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<
    number | null
  >(null);

  const selectedPaymentMethod = data.paymentMethods.find(
    (method) => method.id === editingPaymentMethod,
  );

  return (
    <section className="settings-page">
      <header className="page-header">
        <div>
          <h1>Configurações</h1>
          <p>Cadastre as informações que poderão aparecer nas suas faturas.</p>
        </div>
      </header>
      <div className="settings-layout">
        <CompanyForm company={data.company} />
        <div className="settings-column">
          <section
            className="settings-section card"
            aria-labelledby="payment-heading"
          >
            <div className="card-head">
              <div>
                <h2 id="payment-heading" className="section-title">
                  Dados de pagamento
                </h2>
                <p className="section-description">
                  Crie conjuntos diferentes para escolher ao emitir uma fatura.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingPaymentMethod(null);
                  setAddingPaymentMethod(true);
                }}
              >
                Adicionar conjunto
              </Button>
            </div>
            {addingPaymentMethod && (
              <PaymentMethodForm
                key="new"
                onCancel={() => setAddingPaymentMethod(false)}
                onSaved={() => setAddingPaymentMethod(false)}
              />
            )}
            {selectedPaymentMethod && (
              <PaymentMethodForm
                key={selectedPaymentMethod.id}
                paymentMethod={selectedPaymentMethod}
                onCancel={() => setEditingPaymentMethod(null)}
                onSaved={() => setEditingPaymentMethod(null)}
              />
            )}
            {data.paymentMethods.length === 0 && !addingPaymentMethod ? (
              <EmptyState
                icon="invoices"
                title="Nenhum conjunto cadastrado"
                description="Adicione instruções de recebimento, como transferência ou PIX. Elas só serão usadas quando você escolher uma para a fatura."
                headingLevel={3}
                compact
              />
            ) : (
              <ul
                className="payment-method-list"
                aria-label="Dados de pagamento salvos"
              >
                {data.paymentMethods.map((method) => (
                  <li className="payment-method" key={method.id}>
                    <div className="payment-method-copy">
                      <h3>{method.label}</h3>
                      <p>{method.instructions}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Editar ${method.label}`}
                      title={`Editar ${method.label}`}
                      onClick={() => {
                        setAddingPaymentMethod(false);
                        setEditingPaymentMethod(method.id);
                      }}
                    >
                      <EchoIcon name="edit" size={18} />
                      Editar
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <TimerPreferences />
        </div>
      </div>
    </section>
  );
}

function CompanyForm({ company }: { company: Company | null }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (data: CompanyInput) => saveCompanySettings({ data }),
    onSuccess: (company) =>
      queryClient.setQueryData(settingsQueryOptions.queryKey, (current) =>
        current ? { ...current, company } : current,
      ),
  });
  const form = useForm({
    defaultValues: companyValues(company),
    onSubmit: async ({ value }) => {
      try {
        const saved = await save.mutateAsync(value);
        form.reset({
          name: saved.name,
          taxId: saved.taxId ?? "",
          address: saved.address ?? "",
          phone: saved.phone ?? "",
        });
      } catch {
        // The mutation state below gives a visible, recoverable error.
      }
    },
  });
  const dirty = useSelector(form.store, (state) => state.isDirty);
  const draftRef = useUnsavedChanges(dirty);

  return (
    <section
      className="settings-section settings-company card"
      aria-labelledby="company-heading"
    >
      <div>
        <h2 id="company-heading" className="section-title">
          Empresa
        </h2>
        <p className="section-description">
          Use o nome que deve aparecer como emissor nas faturas.
        </p>
      </div>
      <form
        className="settings-form"
        ref={draftRef}
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
      >
        <div className="settings-form-grid">
          <form.Field
            name="name"
            validators={{
              onSubmit: ({ value }) =>
                value.trim() ? undefined : "Informe o nome ou a razão social.",
            }}
          >
            {(field) => (
              <FormField
                label="Nome ou razão social"
                id="company-name"
                required
                error={field.state.meta.errors.join(" ")}
              >
                <Input
                  id="company-name"
                  aria-invalid={field.state.meta.errors.length > 0}
                  aria-describedby={
                    field.state.meta.errors.length
                      ? fieldErrorId("company-name")
                      : undefined
                  }
                  name={field.name}
                  autoComplete="organization"
                  required
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="taxId">
            {(field) => (
              <FormField label="Identificação fiscal" id="company-tax-id">
                <Input
                  id="company-tax-id"
                  name={field.name}
                  autoComplete="off"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="phone">
            {(field) => (
              <FormField label="Telefone" id="company-phone">
                <Input
                  id="company-phone"
                  name={field.name}
                  autoComplete="tel"
                  type="tel"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="address">
            {(field) => (
              <FormField
                label="Endereço"
                id="company-address"
                className="field settings-form-wide"
              >
                <Textarea
                  id="company-address"
                  name={field.name}
                  autoComplete="street-address"
                  rows={3}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
        </div>
        {save.isError && (
          <p className="form-error" role="alert">
            {save.error.message ||
              "Não foi possível salvar. Confira sua conexão e tente novamente."}
          </p>
        )}
        {save.isSuccess && !dirty && (
          <p className="form-success" role="status">
            Dados da empresa salvos.
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(submitting) => (
            <div className="form-actions">
              <Button type="submit" disabled={submitting || save.isPending}>
                {submitting || save.isPending ? "Salvando…" : "Salvar empresa"}
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>
    </section>
  );
}

function PaymentMethodForm({
  paymentMethod,
  onCancel,
  onSaved,
}: {
  paymentMethod?: SavedPaymentMethod;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: PaymentMethodInput) =>
      paymentMethod
        ? updatePaymentMethod({ data: { id: paymentMethod.id, ...data } })
        : createPaymentMethod({ data }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQueryOptions.queryKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          paymentMethods: paymentMethod
            ? current.paymentMethods.map((item) =>
                item.id === saved.id ? saved : item,
              )
            : [...current.paymentMethods, saved],
        };
      });
      toast.success("Dados de pagamento salvos.");
      onSaved();
    },
  });
  const form = useForm({
    defaultValues: {
      label: paymentMethod?.label ?? "",
      instructions: paymentMethod?.instructions ?? "",
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync(value);
      } catch {
        // The mutation state below gives a visible, recoverable error.
      }
    },
  });
  const dirty = useSelector(form.store, (state) => state.isDirty);
  const draftRef = useUnsavedChanges(dirty);
  const formId = paymentMethod
    ? `payment-method-${paymentMethod.id}`
    : "payment-method-new";

  function requestClose() {
    if (mutation.isPending) return;
    if (dirty && !window.confirm("Descartar as alterações não salvas?")) return;
    onCancel();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent>
        <DialogTitle>
          {paymentMethod
            ? "Editar dados de pagamento"
            : "Adicionar dados de pagamento"}
        </DialogTitle>
        <DialogDescription>
          Informe os dados de recebimento que poderão aparecer nas suas faturas.
        </DialogDescription>
        <form
          className="dialog-form"
          ref={draftRef}
          aria-label={
            paymentMethod
              ? `Editar ${paymentMethod.label}`
              : "Novo conjunto de dados de pagamento"
          }
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <form.Field
            name="label"
            validators={{
              onSubmit: ({ value }) =>
                value.trim() ? undefined : "Informe um rótulo.",
            }}
          >
            {(field) => (
              <FormField
                label="Rótulo"
                id={`${formId}-label`}
                required
                error={field.state.meta.errors.join(" ")}
              >
                <Input
                  id={`${formId}-label`}
                  aria-invalid={field.state.meta.errors.length > 0}
                  aria-describedby={
                    field.state.meta.errors.length
                      ? fieldErrorId(`${formId}-label`)
                      : undefined
                  }
                  name={field.name}
                  autoFocus
                  required
                  autoComplete="off"
                  placeholder="Ex.: Transferência bancária"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field
            name="instructions"
            validators={{
              onSubmit: ({ value }) =>
                value.trim()
                  ? undefined
                  : "Informe as instruções de recebimento.",
            }}
          >
            {(field) => (
              <FormField
                label="Instruções de recebimento"
                id={`${formId}-instructions`}
                required
                error={field.state.meta.errors.join(" ")}
              >
                <Textarea
                  id={`${formId}-instructions`}
                  aria-invalid={field.state.meta.errors.length > 0}
                  aria-describedby={
                    field.state.meta.errors.length
                      ? fieldErrorId(`${formId}-instructions`)
                      : undefined
                  }
                  name={field.name}
                  required
                  rows={4}
                  placeholder="Informe os dados que devem aparecer na fatura."
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          {mutation.isError && (
            <p className="form-error" role="alert">
              {mutation.error.message ||
                "Não foi possível salvar. Confira sua conexão e tente novamente."}
            </p>
          )}
          <div className="form-actions">
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(submitting) => (
                <Button
                  type="submit"
                  disabled={submitting || mutation.isPending}
                >
                  {submitting || mutation.isPending
                    ? "Salvando…"
                    : "Salvar conjunto"}
                </Button>
              )}
            </form.Subscribe>
            <Button
              type="button"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={requestClose}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
