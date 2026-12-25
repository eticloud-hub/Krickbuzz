export interface BallRecord {
  runs_batter: number;
  runs_extra: number;
  extra_type: string;
  is_legal: boolean;
  is_wicket: boolean;
}

export interface Scoreboard {
  runs: number;
  wickets: number;
  overs: string;
  legalBalls: number;
  runRate: number;
}

export function computeScoreboard(balls: BallRecord[]): Scoreboard {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  for (const b of balls) {
    runs += b.runs_batter + b.runs_extra;
    if (b.is_wicket) {
      wickets += 1;
    }
    if (b.is_legal) {
      legalBalls += 1;
    }
  }

  const completedOvers = Math.floor(legalBalls / 6);
  const ballsInCurrentOver = legalBalls % 6;
  const overs = `${completedOvers}.${ballsInCurrentOver}`;

  const runRate = legalBalls === 0 ? 0 : Math.round(((runs / legalBalls) * 6) * 100) / 100;

  return {
    runs,
    wickets,
    overs,
    legalBalls,
    runRate,
  };
}
