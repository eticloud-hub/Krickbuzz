import type { Ball } from "@/types/contract";

export function formatBallBadgeLabel(ball: Ball): string {
  if (ball.isWicket) return "W";
  switch (ball.extraType) {
    case "wide":
      return ball.runsExtra > 1 ? `${ball.runsExtra}Wd` : "Wd";
    case "no_ball":
      return ball.runsBatter > 0 ? `Nb+${ball.runsBatter}` : "Nb";
    case "bye":
      return `B${ball.runsExtra}`;
    case "leg_bye":
      return `LB${ball.runsExtra}`;
    default:
      return String(ball.runsBatter + ball.runsExtra);
  }
}

export function formatOverBall(ball: Ball): string {
  return `${ball.over}.${ball.ballInOver}`;
}
