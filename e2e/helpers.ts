import {
  expect,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

export const password = "senha pessoal de teste no navegador";

const control = `http://127.0.0.1:${process.env.ECHO_TEST_CONTROL_PORT ?? "4319"}`;

type Fixture =
  | "reset-board"
  | "reset-directory"
  | "reset-password"
  | "reset-rate-limit"
  | "reset-settings"
  | "seed-invoices";

/** Puts the test server's data in a known state (see scripts/e2e-server.ts). */
export async function prepare(
  request: APIRequestContext,
  ...fixtures: Fixture[]
) {
  for (const fixture of fixtures)
    expect((await request.post(`${control}/${fixture}`)).status()).toBe(204);
}

/** Signs in on the login page that is already open. */
export async function enter(page: Page) {
  await page.getByLabel("Senha pessoal").fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

/** Picks an option of a shadcn Select, whose menu opens outside the dialog. */
export async function choose(scope: Locator, field: string, option: string) {
  await scope.getByRole("combobox", { name: field }).click();
  await scope.page().getByRole("option", { name: option }).click();
}
