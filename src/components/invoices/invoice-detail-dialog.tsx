import type { SavedInvoice } from "../../queries/invoices";
import { displayDay, hoursDisplayFormatter } from "../../lib/hours-date";
import { formatCents } from "../../lib/invoice-math";
import { duration } from "../../lib/timer-input";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../ui/dialog";

/** The invoice as it was issued: every value comes from its saved copy. */
export function InvoiceDetailDialog({
  invoice,
  onClose,
}: {
  invoice: SavedInvoice | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={invoice !== null} onOpenChange={(open) => !open && onClose()}>
      {invoice && (
        <DialogContent className="dialog-wide invoice-detail-dialog">
          <DialogTitle>Fatura {invoice.number}</DialogTitle>
          <DialogDescription>
            Emitida em{" "}
            {hoursDisplayFormatter(invoice.timezone ?? undefined).format(
              invoice.issuedAt * 1000,
            )}
            {invoice.periodFrom && invoice.periodTo && (
              <>
                {" "}
                · {displayDay(invoice.periodFrom)} a{" "}
                {displayDay(invoice.periodTo)} ({invoice.timezone})
              </>
            )}
          </DialogDescription>
          <div className="invoice-detail-parties">
            <section>
              <h3>Cliente</h3>
              <strong>
                {invoice.clientSnapshot?.name ?? `Cliente #${invoice.clientId}`}
              </strong>
              {invoice.clientSnapshot?.legalName && (
                <span>{invoice.clientSnapshot.legalName}</span>
              )}
              {invoice.clientSnapshot?.taxId && (
                <span>{invoice.clientSnapshot.taxId}</span>
              )}
              {invoice.clientSnapshot?.address && (
                <span>{invoice.clientSnapshot.address}</span>
              )}
            </section>
            <section>
              <h3>Emitente</h3>
              {invoice.companySnapshot ? (
                <>
                  <strong>{invoice.companySnapshot.name}</strong>
                  {invoice.companySnapshot.taxId && (
                    <span>{invoice.companySnapshot.taxId}</span>
                  )}
                  {invoice.companySnapshot.address && (
                    <span>{invoice.companySnapshot.address}</span>
                  )}
                  {invoice.companySnapshot.phone && (
                    <span>{invoice.companySnapshot.phone}</span>
                  )}
                </>
              ) : (
                <span>Dados da empresa não cadastrados na emissão.</span>
              )}
            </section>
          </div>
          {invoice.paymentSnapshot && (
            <section className="invoice-detail-payment">
              <h3>Pagamento · {invoice.paymentSnapshot.label}</h3>
              <p>{invoice.paymentSnapshot.instructions}</p>
            </section>
          )}
          {invoice.exchangeRate && <p>1 USD = {invoice.exchangeRate} BRL</p>}
          <ul className="invoice-detail-lines">
            {invoice.lines.map((line) => (
              <li key={line.projectId}>
                <div>
                  <strong>{line.serviceDescription}</strong>
                  <span>
                    {line.projectName !== line.serviceDescription &&
                      `${line.projectName} · `}
                    {duration(line.hoursSeconds)}
                  </span>
                </div>
                <strong>
                  {formatCents(line.subtotalCents, invoice.currency)}
                </strong>
              </li>
            ))}
          </ul>
          <div className="invoice-total">
            <strong>Total</strong>
            <strong>{formatCents(invoice.totalCents, invoice.currency)}</strong>
          </div>
          <div>
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={`/api/invoices/${invoice.id}/pdf`} />}
            >
              Baixar PDF
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
