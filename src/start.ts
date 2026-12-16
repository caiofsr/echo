import { createMiddleware, createStart } from "@tanstack/react-start";
import { captureException } from "@sentry/core";

// Domain rules throw a plain Error with a message for the person; anything
// else (TypeError, database errors) is a bug worth tracking in Owlee.
const reportUnexpectedErrors = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    try {
      return await next();
    } catch (error) {
      if (error instanceof Error && error.constructor !== Error) {
        console.error(error);
        captureException(error);
      }
      throw error;
    }
  },
);

export const startInstance = createStart(() => ({
  functionMiddleware: [reportUnexpectedErrors],
}));
