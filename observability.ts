import { env } from "node:process";
import * as Sentry from "@sentry/bun";
import {
  context,
  SpanKind,
  SpanStatusCode,
  trace,
  type Tracer,
} from "@opentelemetry/api";
import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  BatchLogRecordProcessor,
  LoggerProvider,
} from "@opentelemetry/sdk-logs";
import { TracerProvider, BatchSpanProcessor } from "@opentelemetry/sdk-trace";
import {
  ATTR_HTTP_REQUEST_METHOD,
  ATTR_HTTP_RESPONSE_STATUS_CODE,
  ATTR_SERVICE_NAME,
  ATTR_URL_PATH,
} from "@opentelemetry/semantic-conventions";

type Handler = (request: Request) => Promise<Response>;

const environment = env.NODE_ENV ?? "development";
const release = env.SOURCE_COMMIT || undefined;

let tracer: Tracer | undefined;
let logger: Logger | undefined;
const flushers: Array<() => Promise<unknown>> = [];

/**
 * Starts error tracking (Sentry protocol) and OTLP logs and traces for Owlee.
 * Each part is enabled only when its variable is set, so local runs send nothing.
 */
export function startObservability() {
  const dsn = env.OWLEE_DSN;
  if (dsn) {
    Sentry.init({
      dsn,
      environment,
      release,
      // Sentry only reports errors. Its default leaves the global OpenTelemetry
      // tracer provider alone, so the OTLP provider below owns the traces.
    });
    flushers.push(() => Sentry.flush(2000));
  }

  const token = env.OWLEE_OTLP_TOKEN;
  if (!token) return;
  const base = (
    env.OWLEE_OTLP_URL ?? "https://owlee.caiofsr.dev.br/otlp"
  ).replace(/\/$/, "");
  const headers = { Authorization: `Bearer ${token}` };
  const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: "echo",
    "deployment.environment.name": environment,
    ...(release ? { "service.version": release } : {}),
  });

  const tracerProvider = new TracerProvider({
    resource,
    spanProcessors: [
      new BatchSpanProcessor({
        exporter: new OTLPTraceExporter({ url: `${base}/v1/traces`, headers }),
      }),
    ],
  });
  // Lets logs and library spans (such as Better Auth's) join the request trace.
  context.setGlobalContextManager(
    new AsyncLocalStorageContextManager().enable(),
  );
  trace.setGlobalTracerProvider(tracerProvider);
  tracer = tracerProvider.getTracer("echo");

  const loggerProvider = new LoggerProvider({
    resource,
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({ url: `${base}/v1/logs`, headers }),
      }),
    ],
  });
  logger = loggerProvider.getLogger("echo");
  flushers.push(
    () => tracerProvider.forceFlush(),
    () => loggerProvider.forceFlush(),
  );
  forwardConsole();
}

/** Wraps the HTTP handler in a server span and reports what it throws. */
export async function observeRequest(
  request: Request,
  handler: Handler,
): Promise<Response> {
  const started = performance.now();
  const { pathname } = new URL(request.url);
  const route = routeName(pathname);
  if (!tracer) return report(request, route, handler);
  const span = tracer.startSpan(`${request.method} ${route}`, {
    kind: SpanKind.SERVER,
    attributes: {
      [ATTR_HTTP_REQUEST_METHOD]: request.method,
      [ATTR_URL_PATH]: route,
    },
  });
  return context.with(trace.setSpan(context.active(), span), async () => {
    try {
      const response = await report(request, route, handler);
      span.setAttribute(ATTR_HTTP_RESPONSE_STATUS_CODE, response.status);
      if (response.status >= 500)
        span.setStatus({ code: SpanStatusCode.ERROR });
      emit(
        response.status >= 500 ? "error" : "info",
        `${request.method} ${route} ${response.status}`,
        {
          [ATTR_HTTP_REQUEST_METHOD]: request.method,
          [ATTR_URL_PATH]: route,
          [ATTR_HTTP_RESPONSE_STATUS_CODE]: response.status,
          "http.server.duration_ms": Math.round(performance.now() - started),
        },
      );
      return response;
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw error;
    } finally {
      span.end();
    }
  });
}

async function report(request: Request, route: string, handler: Handler) {
  try {
    return await handler(request);
  } catch (error) {
    Sentry.captureException(error, {
      tags: { "http.method": request.method, "url.path": route },
    });
    emit("error", `${request.method} ${route} falhou`, {
      "exception.message": String((error as Error)?.message ?? error),
    });
    throw error;
  }
}

/** Sends what is still buffered before the process exits. */
export async function flushObservability() {
  await Promise.allSettled(flushers.map((flush) => flush()));
}

// Ids in paths would make every request its own route.
function routeName(pathname: string) {
  return pathname
    .split("/")
    .map((part) =>
      /^[0-9a-f-]{16,}$/i.test(part) ||
      /^\d+$/.test(part) ||
      /^[0-9a-f-]{16,}\.\w+$/i.test(part)
        ? ":id"
        : part,
    )
    .join("/");
}

const severities = {
  debug: SeverityNumber.DEBUG,
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
} as const;

function emit(
  level: keyof typeof severities,
  body: string,
  attributes: Record<string, string | number> = {},
) {
  logger?.emit({
    severityNumber: severities[level],
    severityText: level.toUpperCase(),
    body,
    attributes,
  });
}

// Keeps stdout as it is and also ships every console line to Owlee.
function forwardConsole() {
  for (const level of ["debug", "info", "warn", "error"] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      emit(level, args.map(format).join(" "));
    };
  }
  const log = console.log.bind(console);
  console.log = (...args: unknown[]) => {
    log(...args);
    emit("info", args.map(format).join(" "));
  };
}

function format(value: unknown) {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.stack ?? value.message;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
