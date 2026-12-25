import "dotenv/config";
import { SpanStatusCode, trace, type Attributes, type Span } from "@opentelemetry/api";
import { logger } from "../utils/logger.js";

const SERVICE_NAME = "krickbuzz-live-backend";
const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();

let started = false;

async function initTelemetry(): Promise<void> {
  if (!endpoint || started) return;
  started = true;

  try {
    const [{ NodeSDK }, { getNodeAutoInstrumentations }, { OTLPTraceExporter }] =
      await Promise.all([
        import("@opentelemetry/sdk-node"),
        import("@opentelemetry/auto-instrumentations-node"),
        import("@opentelemetry/exporter-trace-otlp-http"),
      ]);

    const normalizedUrl = endpoint.endsWith("/v1/traces")
      ? endpoint
      : `${endpoint.replace(/\/+$/, "")}/v1/traces`;

    const sdk = new NodeSDK({
      serviceName: SERVICE_NAME,
      traceExporter: new OTLPTraceExporter({ url: normalizedUrl }),
      instrumentations: [
        getNodeAutoInstrumentations({
          "@opentelemetry/instrumentation-fs": { enabled: false },
        }),
      ],
    });

    sdk.start();
    logger.info({ service: SERVICE_NAME }, "OpenTelemetry tracing initialized");

    const shutdown = () => {
      void sdk.shutdown().catch((err) => {
        logger.warn({ err }, "OpenTelemetry shutdown error");
      });
    };
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
  } catch (err) {
    logger.warn({ err }, "OpenTelemetry initialization failed; continuing without tracing");
  }
}

// Strict no-op when OTEL_EXPORTER_OTLP_ENDPOINT is unset.
if (endpoint) {
  void initTelemetry();
}

export const tracer = trace.getTracer(SERVICE_NAME);

/**
 * Wraps an async operation in an OpenTelemetry span (no-op when OTEL is disabled).
 * Never pass passwords, tokens, API keys, or raw chat text in `attributes`.
 */
export async function withSpan<T>(
  name: string,
  attributes: Attributes,
  fn: (span: Span) => Promise<T>
): Promise<T> {
  return tracer.startActiveSpan(name, { attributes }, async (span) => {
    try {
      const result = await fn(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (err) {
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: err instanceof Error ? err.message : "Error",
      });
      if (err instanceof Error) {
        span.recordException(err);
      }
      throw err;
    } finally {
      span.end();
    }
  });
}
