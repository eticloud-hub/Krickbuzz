import type { WsFrame } from "@/types/contract";

export type WsConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "error";

export interface MatchSocketOptions {
  matchId: string;
  /** Returns the latest known ball sequence number for gap-free replay on reconnect. */
  getLastSeq: () => number;
  onFrame: (frame: WsFrame) => void;
  onStatusChange?: (status: WsConnectionStatus, attempt: number) => void;
  url?: string;
}

const DEFAULT_WS_URL = "ws://localhost:4000/ws";
const BASE_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 5000;
const MAX_JITTER_MS = 250;

export function calculateReconnectDelayMs(attempt: number): number {
  const exponential = Math.min(
    BASE_BACKOFF_MS * Math.pow(2, Math.max(0, attempt)),
    MAX_BACKOFF_MS
  );
  const jitter = Math.floor(Math.random() * MAX_JITTER_MS);
  return exponential + jitter;
}

function resolveWsBaseUrl(overrideUrl?: string): string {
  if (overrideUrl?.trim()) return overrideUrl.trim();
  const envUrl = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (envUrl) return envUrl;
  if (typeof window !== "undefined" && window.location.hostname) {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${protocol}//${window.location.hostname}:4000/ws`;
  }
  return DEFAULT_WS_URL;
}

function buildSocketUrl(baseUrl: string, matchId: string, since: number): string {
  const separator = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${separator}matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(String(since))}`;
}

export class MatchSocketClient {
  private readonly matchId: string;
  private readonly getLastSeq: () => number;
  private readonly onFrame: (frame: WsFrame) => void;
  private readonly onStatusChange?: (
    status: WsConnectionStatus,
    attempt: number
  ) => void;
  private readonly baseUrl: string;

  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private manuallyClosed = false;
  private status: WsConnectionStatus = "idle";

  constructor(options: MatchSocketOptions) {
    this.matchId = options.matchId;
    this.getLastSeq = options.getLastSeq;
    this.onFrame = options.onFrame;
    this.onStatusChange = options.onStatusChange;
    this.baseUrl = resolveWsBaseUrl(options.url);
  }

  getStatus(): WsConnectionStatus {
    return this.status;
  }

  connect(): void {
    if (typeof window === "undefined") return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.manuallyClosed = false;
    this.clearReconnectTimer();
    this.openSocket();
  }

  disconnect(): void {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    this.attempt = 0;

    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close(1000, "Client disconnect");
      }
    }

    this.setStatus("disconnected");
  }

  private openSocket(): void {
    const since = Math.max(0, this.getLastSeq());
    const targetUrl = buildSocketUrl(this.baseUrl, this.matchId, since);

    this.setStatus(this.attempt === 0 ? "connecting" : "reconnecting");

    try {
      const socket = new WebSocket(targetUrl);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.attempt = 0;
        this.setStatus("connected");
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        this.handleMessage(event.data);
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        this.setStatus("error");
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.ws = null;
        if (this.manuallyClosed) {
          this.setStatus("disconnected");
          return;
        }
        this.scheduleReconnect();
      };
    } catch {
      this.ws = null;
      this.setStatus("error");
      this.scheduleReconnect();
    }
  }

  private handleMessage(raw: unknown): void {
    if (typeof raw !== "string") return;
    try {
      const parsed = JSON.parse(raw) as WsFrame;
      if (parsed && typeof parsed === "object" && "type" in parsed) {
        this.onFrame(parsed);
      }
    } catch {
      // Ignore malformed frames cleanly without tearing down the socket
    }
  }

  private scheduleReconnect(): void {
    if (this.manuallyClosed) return;
    this.clearReconnectTimer();

    const delayMs = calculateReconnectDelayMs(this.attempt);
    this.setStatus("reconnecting");
    this.attempt += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manuallyClosed) {
        this.openSocket();
      }
    }, delayMs);
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setStatus(next: WsConnectionStatus): void {
    this.status = next;
    this.onStatusChange?.(next, this.attempt);
  }
}
