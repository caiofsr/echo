import { expect, test } from "bun:test";
import * as v from "valibot";
import { taskInputSchema } from "../src/lib/board-input";
import { preferencesSchema } from "../src/lib/timer-input";
import { validate } from "../src/lib/validate";

test("erro de validação chega como texto legível, não como JSON", () => {
  expect(() =>
    validate(preferencesSchema)({
      hourlyRateCents: 0,
      currency: "BRL",
      timezone: "Marte/Olympus",
    }),
  ).toThrow(new Error("Informe um fuso horário válido."));
  expect(() => validate(taskInputSchema)({ title: " ", columnId: 1 })).toThrow(
    new Error("Informe o título da tarefa."),
  );
});

test("esquema sem mensagem própria responde em português e devolve o valor tratado", () => {
  const schema = v.object({ name: v.pipe(v.string(), v.trim()) });
  expect(() => validate(schema)({ name: 1 } as never)).toThrow(
    new Error("Dados inválidos."),
  );
  expect(validate(schema)({ name: " Echo " })).toEqual({ name: "Echo" });
});
