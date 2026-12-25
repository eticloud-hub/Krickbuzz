/**
 * Scale-ready domain models for catalog, editorial, rankings, and broadcasts.
 * Kept separate from the frozen real-time API contract in contract.ts.
 */

import type { MatchFormat, MatchStatus } from "./contract";

export interface Series {
  id: string;
  name: string;
  shortName: string;
  category: "international" | "league" | "domestic" | "women";
  startDate: string;
  endDate: string;
  matchCount: number;
  status: MatchStatus;
  hostCountry?: string;
  formats: MatchFormat[];
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  code: string;
  accentColor?: string;
  logoUrl?: string;
  isInternational?: boolean;
}

export interface TeamProfile extends Team {
  ranking?: Partial<Record<MatchFormat, number>>;
  captain?: string;
  coach?: string;
  homeGround?: string;
  recentForm?: ("W" | "L" | "T" | "NR")[];
  squadSize?: number;
}

export type PlayerRole =
  | "batter"
  | "bowler"
  | "all_rounder"
  | "wicket_keeper";

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  teamId: string;
  teamName: string;
  role: PlayerRole;
  battingStyle?: string;
  bowlingStyle?: string;
  jerseyNumber?: number;
  avatarUrl?: string;
  stats?: {
    matches: number;
    runs: number;
    wickets: number;
    battingAverage?: number;
    strikeRate?: number;
    economy?: number;
  };
}

export interface RankingRow {
  rank: number;
  previousRank?: number;
  rating: number;
  entityId: string;
  name: string;
  teamShortName: string;
  format: MatchFormat;
  category: "teams" | "batting" | "bowling" | "all_rounders";
}

export interface PointsTableRow {
  position: number;
  teamId: string;
  teamName: string;
  teamShortName: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
  qualified?: boolean;
  recentForm?: ("W" | "L" | "NR")[];
}

export interface StreamItem {
  id: string;
  title: string;
  subtitle?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  isLive: boolean;
  matchId?: string;
  viewerCount?: number;
  category: "live" | "highlight" | "analysis" | "press_conference";
  publishedAt: string;
}

export interface NewsArticle {
  id: string;
  headline: string;
  summary: string;
  author: string;
  category: string;
  imageUrl?: string;
  publishedAt: string;
  readTimeMinutes: number;
  relatedMatchId?: string;
  relatedSeriesId?: string;
}

export interface StoryReel {
  id: string;
  title: string;
  caption?: string;
  coverUrl?: string;
  accentColor?: string;
  durationSeconds: number;
  matchId?: string;
  isNew?: boolean;
  publishedAt: string;
}

export interface MatchOfficial {
  id: string;
  name: string;
  role: "on_field_umpire" | "third_umpire" | "match_referee" | "fourth_umpire";
  country: string;
}
