import * as v from "valibot";

/**
 * Validator for server functions. Start turns the issues of a bare schema into
 * a JSON message, which would reach the screen; this throws the first issue's
 * text instead, falling back to Portuguese for schemas without their own copy.
 */
export function validate<const S extends v.GenericSchema>(schema: S) {
  return (input: v.InferInput<S>): v.InferOutput<S> =>
    v.parse(schema, input, { message: "Dados inválidos." });
}
