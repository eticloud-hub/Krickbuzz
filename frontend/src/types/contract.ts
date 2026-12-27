/**
 * Frozen API & WebSocket contract for Krickbuzz Live.
 * Single source of truth shared across frontend clients, store, and UI.
 */

export type UserRole = "fan" | "user" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface HealthResponse {
  status: "ok";
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface OtpRequestPayload {
  email: string;
}

export interface OtpRequestResponse {
  sent: boolean;
  message: string;
}

export interface OtpVerifyPayload {
  email: string;
  otp: string;
}

export type MatchStatus = "upcoming" | "live" | "completed" | "abandoned";

export type MatchFormat = "T20" | "ODI" | "TEST" | "T10";

export type ExtraType =
  | "none"
  | "wide"
  | "no_ball"
  | "bye"
  | "leg_bye"
  | "penalty"
  | null;

export interface ScoreboardSnapshot {
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  runRate: number;
}

export interface MatchSummary {
  id: string;
  title: string;
  shortTitle?: string;
  seriesName?: string;
  format?: MatchFormat;
  status: MatchStatus;
  source?: "simulator" | "live_api" | string;
  venue?: string;
  startTime?: string;
  statusText?: string;
  teamA: {
    name: string;
    shortName: string;
    score?: string;
    overs?: string;
  };
  teamB: {
    name: string;
    shortName: string;
    score?: string;
    overs?: string;
  };
  currentInnings?: number;
  scoreboard?: ScoreboardSnapshot;
}

export interface MatchesResponse {
  matches: MatchSummary[];
}

export interface Ball {
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: ExtraType;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  commentary: string;
  scoreboard?: ScoreboardSnapshot;
  createdAt: string;
}

export interface MatchBallsResponse {
  balls: Ball[];
}

export interface BallWsFrame extends Ball {
  type: "ball";
  replayed: boolean;
  scoreboard: ScoreboardSnapshot;
}

export interface CommentaryUpdateWsFrame {
  type: "commentary_update";
  matchId: string;
  seq: number;
  commentary: string;
}

export interface ChatUser {
  id: string;
  name: string;
}

export interface ChatMessage {
  matchId: string;
  id: string;
  user: ChatUser;
  text: string;
  createdAt: string;
}

export interface ChatWsFrame extends ChatMessage {
  type: "chat";
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  points: number;
  exactHits: number;
}

export interface LeaderboardUpdateWsFrame {
  type: "leaderboard_update";
  matchId: string;
  innings: number;
  scoredOver: number;
  leaderboard: LeaderboardEntry[];
}

export interface InningsSummary {
  matchId: string;
  innings: number;
  highlights: string[];
}

export interface InningsSummaryWsFrame extends InningsSummary {
  type: "innings_summary";
}

export type WsFrame =
  | BallWsFrame
  | CommentaryUpdateWsFrame
  | ChatWsFrame
  | LeaderboardUpdateWsFrame
  | InningsSummaryWsFrame;

export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface PredictionRequest {
  innings: number;
  over: number;
  bucket: PredictionBucket;
}

export interface PredictionResponse {
  id?: string;
  matchId: string;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  status?: "pending" | "won" | "lost";
  createdAt?: string;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
}

export interface ChatRequest {
  text: string;
}

export interface ChatResponse {
  message?: ChatMessage;
  id?: string;
  matchId?: string;
  user?: ChatUser;
  text?: string;
  createdAt?: string;
}

export interface AskRequest {
  question: string;
}

export interface AskResponse {
  answer: string;
  grounded: boolean;
  provider?: "gemini" | "fallback";
}

export interface SimulateResponse {
  ball: Ball;
}

export interface SummaryTriggerResponse {
  matchId: string;
  innings: number;
  summary?: InningsSummary;
}

export interface VapidPublicKeyResponse {
  publicKey?: string | null;
  vapidPublicKey?: string | null;
}

export interface PushSubscribeResponse {
  subscribed?: boolean;
  ok?: boolean;
}

export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "NETWORK_ERROR"
  | "SERVER_ERROR"
  | "UNKNOWN_ERROR";
