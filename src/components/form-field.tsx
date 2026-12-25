import type { ReactNode } from "react";

/** Id of the message `FormField` shows, for the control's aria-describedby. */
export const fieldErrorId = (id: string) => `${id}-error`;

/** Label, control and error message, laid out the same in every form. */
export function FormField({
  label,
  id,
  required,
  error,
  className = "field",
  children,
}: {
  label: string;
  id: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label className="field-label" htmlFor={id}>
        {label}
        {required && <span className="required-mark"> (obrigatório)</span>}
      </label>
      {children}
      {error && (
        <p id={fieldErrorId(id)} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
