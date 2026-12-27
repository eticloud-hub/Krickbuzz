import type {
  ApiErrorCode,
  AskRequest,
  AskResponse,
  AuthResponse,
  HealthResponse,
  LeaderboardResponse,
  LoginRequest,
  MatchBallsResponse,
  MatchesResponse,
  OtpRequestPayload,
  OtpRequestResponse,
  OtpVerifyPayload,
  PredictionRequest,
  PredictionResponse,
  PushSubscribeResponse,
  SignupRequest,
  SimulateResponse,
  SummaryTriggerResponse,
  VapidPublicKeyResponse,
  ChatRequest,
  ChatResponse,
} from "@/types/contract";

const DEFAULT_API_URL = "http://localhost:4000";
const DEFAULT_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "headers" | "body"> {
  token?: string | null;
  headers?: Record<string, string>;
  body?: unknown;
  /** Request timeout in milliseconds (defaults to 8000ms). */
  timeoutMs?: number;
}

function getBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) {
    // If explicitly set to localhost while viewed on a LAN IP, keep env unless unreachable
    return envUrl.replace(/\/+$/, "");
  }
  if (typeof window !== "undefined" && window.location.hostname) {
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    return `${protocol}//${window.location.hostname}:4000`;
  }
  return DEFAULT_API_URL;
}

function mapStatusToError(
  status: number,
  serverMessage?: string
): { code: ApiErrorCode; message: string } {
  switch (status) {
    case 401:
      return {
        code: "UNAUTHORIZED",
        message: serverMessage || "Authentication required. Please sign in.",
      };
    case 403:
      return {
        code: "FORBIDDEN",
        message:
          serverMessage || "You do not have permission to perform this action.",
      };
    case 404:
      return {
        code: "NOT_FOUND",
        message: serverMessage || "The requested resource was not found.",
      };
    case 409:
      return {
        code: "CONFLICT",
        message:
          serverMessage ||
          "A conflict occurred. This action may already have been submitted.",
      };
    case 422:
      return {
        code: "VALIDATION_ERROR",
        message:
          serverMessage || "Please check your input and try again.",
      };
    case 429:
      return {
        code: "RATE_LIMITED",
        message:
          serverMessage || "Too many requests. Please wait a moment and retry.",
      };
    default:
      if (status >= 500) {
        return {
          code: "SERVER_ERROR",
          message: serverMessage || "Server error. Please try again shortly.",
        };
      }
      return {
        code: "UNKNOWN_ERROR",
        message: serverMessage || `Request failed with status ${status}.`,
      };
  }
}

function extractErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.details) && record.details.length > 0) {
    const first = record.details[0];
    if (first && typeof first === "object") {
      const detail = first as Record<string, unknown>;
      const field =
        typeof detail.field === "string" && detail.field.trim()
          ? `${detail.field}: `
          : "";
      if (typeof detail.message === "string" && detail.message.trim()) {
        return `${field}${detail.message}`;
      }
    }
  }
  if (typeof record.message === "string" && record.message.trim()) {
    return record.message;
  }
  if (typeof record.error === "string" && record.error.trim()) {
    return record.error;
  }
  return undefined;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { token, headers = {}, body, timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = options;
  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (token) {
    requestHeaders["Authorization"] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  let didTimeout = false;
  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", forwardAbort, { once: true });
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (didTimeout) {
      throw new ApiError(408, "NETWORK_ERROR", "Request timed out — retry", err);
    }
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      err instanceof Error ? err.message : "Network connection failed.",
      err
    );
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener("abort", forwardAbort);
    }
  }

  const contentType = response.headers.get("content-type") ?? "";
  let payload: unknown = null;
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else if (response.status !== 204) {
    try {
      const text = await response.text();
      payload = text ? { message: text } : null;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const normalized = mapStatusToError(
      response.status,
      extractErrorMessage(payload)
    );
    throw new ApiError(response.status, normalized.code, normalized.message, payload);
  }

  return payload as T;
}

/**
 * Typed convenience helpers mapped 1:1 to the frozen API contract.
 */
export const api = {
  health: () => apiRequest<HealthResponse>("/api/health"),

  signup: (payload: SignupRequest) =>
    apiRequest<AuthResponse>("/api/auth/signup", {
      method: "POST",
      body: payload,
    }),

  login: (payload: LoginRequest) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: payload,
    }),

  requestOtp: (payload: OtpRequestPayload) =>
    apiRequest<OtpRequestResponse>("/api/auth/otp/request", {
      method: "POST",
      body: payload,
    }),

  verifyOtp: (payload: OtpVerifyPayload) =>
    apiRequest<AuthResponse>("/api/auth/otp/verify", {
      method: "POST",
      body: payload,
    }),

  listMatches: (token?: string | null) =>
    apiRequest<MatchesResponse>("/api/matches", { token }),

  getMatchBalls: (matchId: string, since = 0, token?: string | null) =>
    apiRequest<MatchBallsResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/balls?since=${encodeURIComponent(String(since))}`,
      { token }
    ),

  submitPrediction: (
    matchId: string,
    payload: PredictionRequest,
    token: string
  ) =>
    apiRequest<PredictionResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/predictions`,
      { method: "POST", body: payload, token }
    ),

  getLeaderboard: (matchId: string, token?: string | null) =>
    apiRequest<LeaderboardResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/leaderboard`,
      { token }
    ),

  sendChat: (matchId: string, payload: ChatRequest, token: string) =>
    apiRequest<ChatResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/chat`,
      { method: "POST", body: payload, token }
    ),

  askQuestion: (matchId: string, payload: AskRequest, token?: string | null) =>
    apiRequest<AskResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/ask`,
      { method: "POST", body: payload, token }
    ),

  simulateBall: (matchId: string, token: string) =>
    apiRequest<SimulateResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/simulate`,
      { method: "POST", token }
    ),

  triggerInningsSummary: (matchId: string, innings: number, token: string) =>
    apiRequest<SummaryTriggerResponse>(
      `/api/matches/${encodeURIComponent(matchId)}/summary/trigger?innings=${encodeURIComponent(String(innings))}`,
      { method: "POST", token }
    ),

  getVapidPublicKey: (token?: string | null) =>
    apiRequest<VapidPublicKeyResponse>("/api/push/vapid-public-key", {
      token,
    }),

  subscribePush: (
    matchId: string,
    subscription: PushSubscriptionJSON,
    token?: string | null
  ) =>
    apiRequest<PushSubscribeResponse>("/api/push/subscribe", {
      method: "POST",
      body: { matchId, subscription },
      token,
    }),

  unsubscribePush: (endpoint: string, token?: string | null) =>
    apiRequest<PushSubscribeResponse>("/api/push/unsubscribe", {
      method: "DELETE",
      body: { endpoint },
      token,
    }),
};
