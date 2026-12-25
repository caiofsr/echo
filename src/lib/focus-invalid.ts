/** Moves focus to the first field with an error, once the errors are on screen. */
export function focusFirstInvalid(form: HTMLElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
