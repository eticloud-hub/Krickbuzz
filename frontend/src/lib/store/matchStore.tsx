"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
} from "react";
import type {
  Ball,
  ChatMessage,
  InningsSummary,
  LeaderboardEntry,
  PredictionResponse,
  WsFrame,
} from "@/types/contract";
import {
  computeScoreboard,
  normalizeBall,
  type ComputedScoreboard,
} from "@/lib/utils/scoreboard";
import type { WsConnectionStatus } from "@/lib/ws/socketClient";

export interface MatchState {
  matchId: string | null;
  ballsBySeq: Map<number, Ball>;
  lastSeq: number;
  chat: ChatMessage[];
  leaderboard: LeaderboardEntry[];
  scoredOver: number | null;
  predictions: PredictionResponse[];
  inningsSummary: InningsSummary | null;
  inningsSummaries: Record<number, InningsSummary>;
  connectionStatus: WsConnectionStatus;
}

export type MatchAction =
  | { type: "RESET_MATCH"; matchId: string | null }
  | { type: "HYDRATE_BALLS"; balls: Ball[] }
  | { type: "APPLY_WS_FRAME"; frame: WsFrame }
  | { type: "SET_CHAT"; messages: ChatMessage[] }
  | { type: "ADD_CHAT"; message: ChatMessage }
  | {
      type: "SET_LEADERBOARD";
      leaderboard: LeaderboardEntry[];
      scoredOver?: number | null;
    }
  | { type: "SET_PREDICTIONS"; predictions: PredictionResponse[] }
  | { type: "ADD_PREDICTION"; prediction: PredictionResponse }
  | { type: "SET_INNINGS_SUMMARY"; summary: InningsSummary }
  | { type: "SET_CONNECTION_STATUS"; status: WsConnectionStatus };

function createInitialState(matchId: string | null = null): MatchState {
  return {
    matchId,
    ballsBySeq: new Map<number, Ball>(),
    lastSeq: 0,
    chat: [],
    leaderboard: [],
    scoredOver: null,
    predictions: [],
    inningsSummary: null,
    inningsSummaries: {},
    connectionStatus: "idle",
  };
}

function appendUniqueChat(
  existing: ChatMessage[],
  incoming: ChatMessage
): ChatMessage[] {
  if (existing.some((msg) => msg.id === incoming.id)) {
    return existing;
  }
  return [...existing, incoming];
}

function upsertPrediction(
  existing: PredictionResponse[],
  incoming: PredictionResponse
): PredictionResponse[] {
  const index = existing.findIndex(
    (item) =>
      item.matchId === incoming.matchId &&
      item.innings === incoming.innings &&
      item.over === incoming.over
  );
  if (index === -1) {
    return [...existing, incoming];
  }
  const copy = [...existing];
  copy[index] = incoming;
  return copy;
}

export function matchReducer(
  state: MatchState,
  action: MatchAction
): MatchState {
  switch (action.type) {
    case "RESET_MATCH":
      return createInitialState(action.matchId);

    case "HYDRATE_BALLS": {
      if (action.balls.length === 0) return state;
      const nextMap = new Map(state.ballsBySeq);
      let nextLastSeq = state.lastSeq;
      for (const rawBall of action.balls) {
        const ball = normalizeBall(rawBall);
        nextMap.set(ball.seq, ball);
        if (ball.seq > nextLastSeq) {
          nextLastSeq = ball.seq;
        }
      }
      return { ...state, ballsBySeq: nextMap, lastSeq: nextLastSeq };
    }

    case "APPLY_WS_FRAME": {
      const { frame } = action;
      switch (frame.type) {
        case "ball": {
          const nextMap = new Map(state.ballsBySeq);
          const { type: _type, replayed: _replayed, scoreboard: _sb, ...rawBall } = frame;
          void _type;
          void _replayed;
          void _sb;
          const ball = normalizeBall(rawBall);
          nextMap.set(ball.seq, ball);
          return {
            ...state,
            ballsBySeq: nextMap,
            lastSeq: Math.max(state.lastSeq, ball.seq),
          };
        }

        case "commentary_update": {
          const existing = state.ballsBySeq.get(frame.seq);
          if (!existing) return state;
          const nextMap = new Map(state.ballsBySeq);
          nextMap.set(frame.seq, {
            ...existing,
            commentary: frame.commentary,
          });
          return { ...state, ballsBySeq: nextMap };
        }

        case "chat": {
          const { type: _type, ...message } = frame;
          void _type;
          return {
            ...state,
            chat: appendUniqueChat(state.chat, message),
          };
        }

        case "leaderboard_update":
          return {
            ...state,
            leaderboard: frame.leaderboard,
            scoredOver: frame.scoredOver,
          };

        case "innings_summary": {
          const summary: InningsSummary = {
            matchId: frame.matchId,
            innings: frame.innings,
            highlights: frame.highlights,
          };
          return {
            ...state,
            inningsSummary: summary,
            inningsSummaries: {
              ...state.inningsSummaries,
              [frame.innings]: summary,
            },
          };
        }
      }
    }

    case "SET_CHAT":
      return { ...state, chat: action.messages };

    case "ADD_CHAT":
      return { ...state, chat: appendUniqueChat(state.chat, action.message) };

    case "SET_LEADERBOARD":
      return {
        ...state,
        leaderboard: action.leaderboard,
        scoredOver:
          action.scoredOver !== undefined
            ? action.scoredOver
            : state.scoredOver,
      };

    case "SET_PREDICTIONS":
      return { ...state, predictions: action.predictions };

    case "ADD_PREDICTION":
      return {
        ...state,
        predictions: upsertPrediction(state.predictions, action.prediction),
      };

    case "SET_INNINGS_SUMMARY":
      return {
        ...state,
        inningsSummary: action.summary,
        inningsSummaries: {
          ...state.inningsSummaries,
          [action.summary.innings]: action.summary,
        },
      };

    case "SET_CONNECTION_STATUS":
      if (state.connectionStatus === action.status) return state;
      return { ...state, connectionStatus: action.status };

    default:
      return state;
  }
}

export interface MatchStoreValue {
  state: MatchState;
  balls: Ball[];
  scoreboard: ComputedScoreboard;
  dispatch: React.Dispatch<MatchAction>;
  resetMatch: (matchId: string | null) => void;
  hydrateBalls: (balls: Ball[]) => void;
  applyWsFrame: (frame: WsFrame) => void;
  addChatMessage: (message: ChatMessage) => void;
  setLeaderboard: (
    leaderboard: LeaderboardEntry[],
    scoredOver?: number | null
  ) => void;
  addPrediction: (prediction: PredictionResponse) => void;
  setConnectionStatus: (status: WsConnectionStatus) => void;
}

const MatchStoreContext = createContext<MatchStoreValue | null>(null);

export interface MatchStoreProviderProps {
  initialMatchId?: string | null;
  children: React.ReactNode;
}

export function MatchStoreProvider({
  initialMatchId = null,
  children,
}: MatchStoreProviderProps) {
  const [state, dispatch] = useReducer(
    matchReducer,
    initialMatchId,
    createInitialState
  );

  const balls = useMemo(
    () =>
      Array.from(state.ballsBySeq.values()).sort((a, b) => a.seq - b.seq),
    [state.ballsBySeq]
  );

  const scoreboard = useMemo(() => computeScoreboard(balls), [balls]);

  const resetMatch = useCallback(
    (matchId: string | null) => dispatch({ type: "RESET_MATCH", matchId }),
    []
  );

  const hydrateBalls = useCallback(
    (nextBalls: Ball[]) =>
      dispatch({ type: "HYDRATE_BALLS", balls: nextBalls }),
    []
  );

  const applyWsFrame = useCallback(
    (frame: WsFrame) => dispatch({ type: "APPLY_WS_FRAME", frame }),
    []
  );

  const addChatMessage = useCallback(
    (message: ChatMessage) => dispatch({ type: "ADD_CHAT", message }),
    []
  );

  const setLeaderboard = useCallback(
    (leaderboard: LeaderboardEntry[], scoredOver?: number | null) =>
      dispatch({ type: "SET_LEADERBOARD", leaderboard, scoredOver }),
    []
  );

  const addPrediction = useCallback(
    (prediction: PredictionResponse) =>
      dispatch({ type: "ADD_PREDICTION", prediction }),
    []
  );

  const setConnectionStatus = useCallback(
    (status: WsConnectionStatus) =>
      dispatch({ type: "SET_CONNECTION_STATUS", status }),
    []
  );

  const value = useMemo<MatchStoreValue>(
    () => ({
      state,
      balls,
      scoreboard,
      dispatch,
      resetMatch,
      hydrateBalls,
      applyWsFrame,
      addChatMessage,
      setLeaderboard,
      addPrediction,
      setConnectionStatus,
    }),
    [
      state,
      balls,
      scoreboard,
      resetMatch,
      hydrateBalls,
      applyWsFrame,
      addChatMessage,
      setLeaderboard,
      addPrediction,
      setConnectionStatus,
    ]
  );

  return (
    <MatchStoreContext.Provider value={value}>
      {children}
    </MatchStoreContext.Provider>
  );
}

export function useMatchStore(): MatchStoreValue {
  const ctx = useContext(MatchStoreContext);
  if (!ctx) {
    throw new Error("useMatchStore must be used within a MatchStoreProvider.");
  }
  return ctx;
}
