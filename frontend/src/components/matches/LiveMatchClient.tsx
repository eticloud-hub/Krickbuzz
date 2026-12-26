"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Sparkles, WifiOff, X } from "lucide-react";
import { AppHeader, ErrorBanner, UnderlineTabs } from "@/components/ui";
import { ScoreboardHeader } from "@/components/scoreboard/ScoreboardHeader";
import { LiveMatchTab } from "@/components/scoreboard/LiveMatchTab";
import { ScorecardTab } from "@/components/scoreboard/ScorecardTab";
import { CommentaryTab } from "@/components/feed/CommentaryTab";
import { PredictTab } from "@/components/predictions/PredictTab";
import { ChatTab } from "@/components/chat/ChatTab";
import { AskTab } from "@/components/ask/AskTab";
import { api, ApiError } from "@/lib/api/client";
import { findCatalogMatchById } from "@/lib/mock/catalogData";
import { useAuth } from "@/lib/store/authStore";
import { useMatchStore } from "@/lib/store/matchStore";
import {
  setWicketAlertsEnabled,
  useWicketAlerts,
} from "@/lib/store/notificationsStore";
import {
  loadCachedScoreboard,
  saveCachedScoreboard,
} from "@/lib/utils/offlineScorecard";
import {
  subscribeToWicketPush,
  unsubscribeFromWicketPush,
} from "@/lib/utils/webPush";
import { MatchSocketClient } from "@/lib/ws/socketClient";

type MatchTabKey =
  | "live"
  | "scorecard"
  | "commentary"
  | "predict"
  | "chat"
  | "ask";

const MATCH_TABS: readonly { key: MatchTabKey; label: string }[] = [
  { key: "live", label: "Live" },
  { key: "scorecard", label: "Scorecard" },
  { key: "commentary", label: "Commentary" },
  { key: "predict", label: "Predict" },
  { key: "chat", label: "Chat" },
  { key: "ask", label: "Ask AI" },
];

const VALID_TABS = new Set<MatchTabKey>([
  "live",
  "scorecard",
  "commentary",
  "predict",
  "chat",
  "ask",
]);

function resolveInitialTab(tab?: string): MatchTabKey {
  if (!tab) return "live";
  const normalized = tab.trim().toLowerCase() as MatchTabKey;
  return VALID_TABS.has(normalized) ? normalized : "live";
}

function subscribeOnlineStatus(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

export interface LiveMatchClientProps {
  matchId: string;
  initialTab?: string;
}

export function LiveMatchClient({ matchId, initialTab }: LiveMatchClientProps) {
  const { token, isAdmin } = useAuth();
  const {
    state,
    balls,
    scoreboard,
    hydrateBalls,
    applyWsFrame,
    addChatMessage,
    setLeaderboard,
    addPrediction,
    setConnectionStatus,
  } = useMatchStore();

  const match = findCatalogMatchById(matchId);
  const alertsEnabled = useWicketAlerts().enabled;
  const alertsEnabledRef = useRef(alertsEnabled);
  useEffect(() => {
    alertsEnabledRef.current = alertsEnabled;
  }, [alertsEnabled]);
  const [wicketToast, setWicketToast] = useState<string | null>(null);
  const wicketToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    () => true
  );

  const [activeTab, setActiveTab] = useState<MatchTabKey>(() =>
    resolveInitialTab(initialTab)
  );
  const [loadingBalls, setLoadingBalls] = useState(true);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summaryNotice, setSummaryNotice] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushNotice, setPushNotice] = useState<{
    tone: "info" | "warning" | "error";
    message: string;
  } | null>(null);

  const lastSeqRef = useRef(0);
  useEffect(() => {
    lastSeqRef.current = state.lastSeq;
  }, [state.lastSeq]);

  // Persist latest live scoreboard snapshot for offline PWA viewing
  useEffect(() => {
    if (balls.length > 0) {
      saveCachedScoreboard(matchId, scoreboard);
    }
  }, [matchId, balls.length, scoreboard]);

  // Hydration-safe cached scorecard snapshot read
  const cachedScoreboardRaw = useSyncExternalStore(
    useCallback((cb: () => void) => {
      if (typeof window === "undefined") return () => {};
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    }, []),
    useCallback(() => {
      if (typeof window === "undefined") return null;
      try {
        return window.localStorage.getItem(
          `krickbuzz_scoreboard_cache_v1:${matchId}`
        );
      } catch {
        return null;
      }
    }, [matchId]),
    () => null
  );

  const cachedScoreboard = cachedScoreboardRaw
    ? loadCachedScoreboard(matchId)
    : null;

  const showingCached =
    (!isOnline || Boolean(loadError)) &&
    balls.length === 0 &&
    cachedScoreboard !== null;

  const headerScoreboard = showingCached ? cachedScoreboard : scoreboard;

  const [reloadTick, setReloadTick] = useState(0);

  const retryLoad = useCallback(() => {
    setLoadingBalls(true);
    setLoadingLeaderboard(true);
    setLoadError(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      api.getMatchBalls(matchId, 0, token),
      api.getLeaderboard(matchId, token),
    ]).then(([ballsRes, lbRes]) => {
      if (cancelled) return;

      if (ballsRes.status === "fulfilled") {
        hydrateBalls(ballsRes.value.balls ?? []);
        setLoadError(null);
      } else {
        setLoadError(
          "Could not load initial match deliveries from the backend. Waiting for live stream..."
        );
      }
      setLoadingBalls(false);

      if (lbRes.status === "fulfilled") {
        setLeaderboard(lbRes.value.leaderboard ?? []);
      }
      setLoadingLeaderboard(false);
    });

    const socket = new MatchSocketClient({
      matchId,
      getLastSeq: () => lastSeqRef.current,
      onFrame: (frame) => {
        applyWsFrame(frame);
        if (
          frame.type === "ball" &&
          frame.isWicket &&
          !frame.replayed &&
          alertsEnabledRef.current
        ) {
          const msg = `WICKET! ${frame.batter} out off ${frame.bowler}`;
          setWicketToast(msg);
          if (wicketToastTimerRef.current) {
            clearTimeout(wicketToastTimerRef.current);
          }
          wicketToastTimerRef.current = setTimeout(() => {
            setWicketToast(null);
          }, 5500);
          // Optional subtle alert chime (safe against autoplay blocks)
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext?: typeof AudioContext })
                .webkitAudioContext;
            if (AudioCtx) {
              const ctx = new AudioCtx();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "triangle";
              osc.frequency.value = 660;
              gain.gain.value = 0.08;
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.18);
            }
          } catch {
            // Ignore autoplay restriction errors
          }
          // Browser Notification API fallback (works even on LAN HTTP where SW Push may require HTTPS)
          try {
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("WICKET!", {
                body: `${frame.batter} out off ${frame.bowler}`,
              });
            }
          } catch {
            // Ignore Notification constructor errors on mobile browsers that require SW
          }
        }
      },
      onStatusChange: (status) => {
        setConnectionStatus(status);
      },
    });

    socket.connect();

    return () => {
      cancelled = true;
      if (wicketToastTimerRef.current) {
        clearTimeout(wicketToastTimerRef.current);
      }
      socket.disconnect();
    };
  }, [
    matchId,
    token,
    reloadTick,
    hydrateBalls,
    setLeaderboard,
    applyWsFrame,
    setConnectionStatus,
  ]);

  async function handleSimulateBall() {
    if (!token || !isAdmin || simulating) return;
    setSimError(null);
    setSimulating(true);
    try {
      const res = await api.simulateBall(matchId, token);
      if (res.ball) {
        hydrateBalls([res.ball]);
      }
    } catch (err) {
      setSimError(
        err instanceof ApiError
          ? err.message
          : "Failed to simulate next delivery."
      );
    } finally {
      setSimulating(false);
    }
  }

  const currentInnings =
    balls.length > 0 ? (balls[balls.length - 1]?.innings ?? 1) : 1;

  async function handleGenerateSummary() {
    if (!token || !isAdmin || generatingSummary) return;
    setSimError(null);
    setSummaryNotice(null);
    setGeneratingSummary(true);
    try {
      const res = await api.triggerInningsSummary(
        matchId,
        currentInnings,
        token
      );
      if (res.summary) {
        applyWsFrame({
          type: "innings_summary",
          matchId: res.summary.matchId,
          innings: res.summary.innings,
          highlights: res.summary.highlights,
        });
      }
      setSummaryNotice(
        `AI innings summary triggered for Innings ${res.innings ?? currentInnings}.`
      );
    } catch (err) {
      setSimError(
        err instanceof ApiError
          ? `Summary trigger failed: ${err.message}`
          : "Unable to trigger AI innings summary."
      );
    } finally {
      setGeneratingSummary(false);
    }
  }

  async function handleToggleAlerts() {
    if (pushBusy) return;
    const previous = alertsEnabled;
    const target = !previous;

    // Optimistic flip immediately
    setWicketAlertsEnabled(target);
    setPushBusy(true);
    setPushNotice(null);
    try {
      const result = target
        ? await subscribeToWicketPush(token, matchId)
        : await unsubscribeFromWicketPush(token);

      if (!result.ok) {
        // Roll back on API/permission failure
        setWicketAlertsEnabled(previous);
      } else {
        setWicketAlertsEnabled(result.enabled);
      }
      setPushNotice({
        tone: result.ok ? "info" : "warning",
        message: result.message,
      });
    } catch {
      setWicketAlertsEnabled(previous);
      setPushNotice({
        tone: "error",
        message: "Failed to update wicket push alerts. Reverted.",
      });
    } finally {
      setPushBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-24">
      <div className="sticky top-0 z-40">
        <AppHeader
          title={match.shortTitle ?? match.title}
          subtitle={match.venue}
          showBack
          backFallback="/matches"
          showSearch={false}
          showNotifications
          notificationActive={alertsEnabled}
          onNotifications={() => void handleToggleAlerts()}
        />
      </div>

      <ScoreboardHeader
        match={match}
        scoreboard={headerScoreboard}
        connectionStatus={isOnline ? state.connectionStatus : "disconnected"}
        isAdmin={isAdmin}
        simulating={simulating}
        generatingSummary={generatingSummary}
        onSimulateBall={() => void handleSimulateBall()}
        onGenerateSummary={() => void handleGenerateSummary()}
      />

      <UnderlineTabs
        tabs={MATCH_TABS}
        activeKey={activeTab}
        onChange={setActiveTab}
        ariaLabel="Match centre views"
        variant="navy"
      />

      <main className="flex-1">
        {/* M9 — Prominent AI Innings Summary Card whenever WS event arrives */}
        {state.inningsSummary && activeTab !== "live" && (
          <div className="px-3 pt-3 sm:px-4">
            <section
              aria-label={`AI Innings ${state.inningsSummary.innings} Summary`}
              className="rounded-[var(--radius-lg)] border border-[var(--color-emerald)]/50 bg-[var(--color-mint-band)] p-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  AI Innings {state.inningsSummary.innings} Summary (3 Highlights)
                </span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--color-text-primary)]">
                {state.inningsSummary.highlights.slice(0, 3).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-emerald-dark)]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        <div key={activeTab} className="tab-panel-enter">
          {activeTab === "live" && (
            <LiveMatchTab
              balls={balls}
              scoreboard={scoreboard}
              inningsSummary={state.inningsSummary}
              loading={loadingBalls}
              onOpenScorecard={() => setActiveTab("scorecard")}
            />
          )}

          {activeTab === "scorecard" && (
            <ScorecardTab
              match={match}
              scoreboard={scoreboard}
              loading={loadingBalls}
            />
          )}

          {activeTab === "commentary" && (
            <CommentaryTab balls={balls} loading={loadingBalls} />
          )}

          {activeTab === "predict" && (
            <PredictTab
              matchId={matchId}
              currentInnings={currentInnings}
              legalBalls={scoreboard.legalBalls}
              predictions={state.predictions}
              leaderboard={state.leaderboard}
              scoredOver={state.scoredOver}
              loadingLeaderboard={loadingLeaderboard}
              onPredictionCreated={addPrediction}
            />
          )}

          {activeTab === "chat" && (
            <ChatTab
              matchId={matchId}
              messages={state.chat}
              onMessageSent={addChatMessage}
            />
          )}

          {activeTab === "ask" && <AskTab matchId={matchId} />}
        </div>
      </main>

      {/* Floating notice stack — never pushes match tabs or causes CLS */}
      {(wicketToast ||
        showingCached ||
        !isOnline ||
        (loadError && isOnline) ||
        simError ||
        summaryNotice ||
        pushNotice) && (
        <div
          aria-live="assertive"
          className="pointer-events-none fixed inset-x-0 bottom-3 z-50 mx-auto w-full max-w-[var(--app-max-width)] space-y-2 px-3 sm:px-4"
        >
          {wicketToast && (
            <div
              role="alert"
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-live-red)]/50 bg-[var(--color-live-red)] px-3.5 py-2.5 text-xs font-extrabold text-white shadow-lg"
            >
              <span>{wicketToast}</span>
              <button
                type="button"
                onClick={() => setWicketToast(null)}
                aria-label="Dismiss wicket alert"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {showingCached && cachedScoreboard && (
            <div
              role="status"
              className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-amber-400/50 bg-[var(--color-warning-bg)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-warning-text)] shadow-md"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Offline — showing cached scorecard (last updated{" "}
                  {new Date(cachedScoreboard.updatedAt).toLocaleTimeString()})
                </span>
              </div>
              <button
                type="button"
                onClick={retryLoad}
                className="rounded-full border border-current/30 bg-white/80 px-3 py-1 text-[11px] font-bold hover:bg-white"
              >
                Retry
              </button>
            </div>
          )}

          {!showingCached && !isOnline && (
            <div className="pointer-events-auto shadow-md">
              <ErrorBanner
                tone="warning"
                message="You appear to be offline. Waiting to reconnect to the live feed."
                onRetry={retryLoad}
              />
            </div>
          )}

          {loadError && !showingCached && isOnline && (
            <div className="pointer-events-auto shadow-md">
              <ErrorBanner
                tone="warning"
                message={loadError}
                onRetry={retryLoad}
              />
            </div>
          )}

          {simError && (
            <div className="pointer-events-auto relative shadow-md">
              <ErrorBanner message={simError} className="pr-9" />
              <button
                type="button"
                onClick={() => setSimError(null)}
                aria-label="Dismiss error"
                className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-current hover:bg-black/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {summaryNotice && (
            <div
              role="status"
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-2 text-xs font-semibold text-[var(--color-emerald-text)] shadow-md"
            >
              <span>{summaryNotice}</span>
              <button
                type="button"
                onClick={() => setSummaryNotice(null)}
                aria-label="Dismiss summary notice"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {pushNotice && (
            <div className="pointer-events-auto relative shadow-md">
              <ErrorBanner
                tone={pushNotice.tone}
                message={pushNotice.message}
                className="pr-9"
              />
              <button
                type="button"
                onClick={() => setPushNotice(null)}
                aria-label="Dismiss push alert notice"
                className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-current hover:bg-black/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
