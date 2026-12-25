import { expect, test } from "@playwright/test";
import { enter, prepare } from "./helpers";

test("confere o destino das horas e exclui uma Tarefa em andamento", async ({
  page,
  request,
}) => {
  await prepare(request, "reset-board", "reset-rate-limit");
  await page.goto("/");
  await enter(page);

  const dialog = page.getByRole("dialog");
  const save = async () => {
    await dialog.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  };
  await page.getByRole("button", { name: "Nova coluna" }).click();
  await dialog.getByLabel("Nome da coluna").fill("Em andamento");
  await save();
  await page.getByRole("button", { name: "Adicionar tarefa" }).click();
  const title = "Revisar catálogo";
  await dialog.getByLabel("Título").fill(title);
  await dialog.getByLabel("Descrição").fill("Período preservado");
  await save();
  await page.getByRole("button", { name: `Iniciar ${title}` }).click();
  const timer = page.getByRole("region", { name: "Cronômetro global" });
  await expect(timer).toContainText(title);

  const task = page.getByRole("button", { name: title, exact: true });
  await task.click();
  await dialog.getByRole("button", { name: "Excluir tarefa" }).click();
  await expect(dialog).toContainText(
    "O cronômetro está contando nesta tarefa.",
  );
  await expect(dialog).toContainText("1 registro de horas está associado");
  await dialog.getByRole("button", { name: "Apagar as horas" }).click();
  await dialog.getByRole("button", { name: "Continuar" }).click();
  await expect(dialog).toContainText("O período atual será encerrado");
  await expect(dialog).toContainText("será apagado");
  await expect(
    page.locator("[data-task-card]").filter({ hasText: title }),
  ).toBeVisible();

  const otherTab = await page.context().newPage();
  await otherTab.goto("/");
  const otherTimer = otherTab.getByRole("region", {
    name: "Cronômetro global",
  });
  await otherTimer.getByRole("button", { name: "Parar", exact: true }).click();
  await expect(
    otherTimer.getByRole("button", { name: "Iniciar", exact: true }),
  ).toBeVisible();
  await otherTab.close();

  await dialog
    .getByRole("button", { name: "Salvar período e excluir tarefa" })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "mudaram em outra sessão",
  );
  await dialog.getByRole("button", { name: "Atualizar quadro" }).click();
  await expect(dialog).not.toBeVisible();
  await expect(task).toBeVisible();
  await page.getByRole("button", { name: `Iniciar ${title}` }).click();
  await expect(
    timer.getByRole("button", { name: "Parar", exact: true }),
  ).toBeVisible();

  await task.click();
  await dialog.getByRole("button", { name: "Excluir tarefa" }).click();
  await dialog.getByRole("button", { name: "Preservar as horas" }).click();
  await dialog.getByRole("button", { name: "Continuar" }).click();
  await expect(dialog).toContainText("registros serão preservados sem vínculo");
  await dialog
    .getByRole("button", { name: "Salvar período e excluir tarefa" })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(task).toHaveCount(0);
  // Without the Tarefa there is nothing to resume but free work.
  await expect(
    timer.getByRole("button", { name: "Retomar trabalho livre" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Horas", exact: true }).click();
  const records = page.locator(".hours-record");
  await expect(records).toHaveCount(2);
  for (const record of await records.all()) {
    await expect(record).toContainText("Período preservado");
    await expect(record).toContainText("Sem projeto");
    await expect(record).not.toContainText(title);
  }
});
