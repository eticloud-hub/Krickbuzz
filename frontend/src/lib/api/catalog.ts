/**
 * Clean async catalog service wrappers over mock datasets.
 * Swap the implementation here with real REST calls when backend catalog APIs are ready.
 */

import type { MatchFormat } from "@/types/contract";
import type { NewsArticle, StoryReel, StreamItem } from "@/types/catalog";
import {
  CATALOG_MATCHES,
  DEMO_MATCH,
  type CatalogMatch,
} from "@/lib/mock/catalogData";
import {
  SHOWCASE_NEWS,
  SHOWCASE_PLAYERS,
  SHOWCASE_RANKINGS,
  SHOWCASE_SERIES,
  SHOWCASE_STORIES,
  SHOWCASE_STREAMS,
  SHOWCASE_TEAMS,
  STREAMING_TOURS,
  type ExtendedPlayerProfile,
  type ExtendedRankingRow,
  type ExtendedTeamProfile,
  type RankingCategory,
  type RankingGender,
  type SeriesDetailData,
  type StreamingTour,
} from "@/lib/mock/showcaseData";

export interface HomeFeedData {
  topMatches: CatalogMatch[];
  liveMatches: CatalogMatch[];
  streams: StreamItem[];
  tours: StreamingTour[];
  news: NewsArticle[];
  stories: StoryReel[];
}

export const catalogApi = {
  async getHomeFeed(): Promise<HomeFeedData> {
    const liveMatches = [
      DEMO_MATCH,
      ...CATALOG_MATCHES.filter((m) => m.status === "live"),
    ];
    return {
      topMatches: [DEMO_MATCH, ...CATALOG_MATCHES.slice(0, 4)],
      liveMatches,
      streams: SHOWCASE_STREAMS,
      tours: STREAMING_TOURS,
      news: SHOWCASE_NEWS,
      stories: SHOWCASE_STORIES,
    };
  },

  async getSeriesList(): Promise<SeriesDetailData[]> {
    return SHOWCASE_SERIES;
  },

  async getSeriesDetail(id: string): Promise<SeriesDetailData | null> {
    return SHOWCASE_SERIES.find((s) => s.id === id) ?? SHOWCASE_SERIES[0] ?? null;
  },

  async getTeams(): Promise<ExtendedTeamProfile[]> {
    return SHOWCASE_TEAMS;
  },

  async getTeamProfile(id: string): Promise<ExtendedTeamProfile | null> {
    return SHOWCASE_TEAMS.find((t) => t.id === id) ?? SHOWCASE_TEAMS[0] ?? null;
  },

  async getTeamMatches(teamShortName: string): Promise<CatalogMatch[]> {
    const all = [DEMO_MATCH, ...CATALOG_MATCHES];
    return all.filter(
      (m) =>
        m.teamA.shortName === teamShortName ||
        m.teamB.shortName === teamShortName
    );
  },

  async getPlayers(): Promise<ExtendedPlayerProfile[]> {
    return SHOWCASE_PLAYERS;
  },

  async getPlayerProfile(id: string): Promise<ExtendedPlayerProfile | null> {
    return (
      SHOWCASE_PLAYERS.find((p) => p.id === id) ?? SHOWCASE_PLAYERS[0] ?? null
    );
  },

  async getRankings(params: {
    gender: RankingGender;
    category: RankingCategory;
    format: MatchFormat;
  }): Promise<ExtendedRankingRow[]> {
    return SHOWCASE_RANKINGS.filter(
      (row) =>
        row.gender === params.gender &&
        row.category === params.category &&
        row.format === params.format
    ).sort((a, b) => a.rank - b.rank);
  },

  async getRankingsByGenderAndFormat(
    gender: RankingGender,
    format: MatchFormat
  ): Promise<ExtendedRankingRow[]> {
    return SHOWCASE_RANKINGS.filter(
      (row) => row.gender === gender && row.format === format
    ).sort((a, b) => a.rank - b.rank);
  },

  async getStreams(): Promise<StreamItem[]> {
    return SHOWCASE_STREAMS;
  },

  async getStreamingTours(): Promise<StreamingTour[]> {
    return STREAMING_TOURS;
  },

  async getNews(): Promise<NewsArticle[]> {
    return SHOWCASE_NEWS;
  },

  async getStories(): Promise<StoryReel[]> {
    return SHOWCASE_STORIES;
  },
};
