import type { MatchSummary } from "@/types/contract";
import type { PlayerProfile, Series, Team } from "@/types/catalog";
import type {
  BattingCardRow,
  BowlingCardRow,
  ExtrasBreakdown,
  FallOfWicket,
} from "@/lib/utils/scoreboard";

export type MatchCategory =
  | "international"
  | "league"
  | "domestic"
  | "women";

export interface CatalogMatch extends MatchSummary {
  category: MatchCategory;
  playerOfTheMatch?: string;
  target?: number;
  countdown?: { value: string; label: string }[];
  isDemo?: boolean;
}

export interface TeamInningsCard {
  teamName: string;
  shortName: string;
  score: string;
  overs: string;
  runRate: string;
  batting: BattingCardRow[];
  yetToBat: string[];
  extras: ExtrasBreakdown;
  fallOfWickets: FallOfWicket[];
  bowling: BowlingCardRow[];
}

export const DEMO_MATCH: CatalogMatch = {
  id: "demo",
  title: "India vs Australia",
  shortTitle: "IND vs AUS",
  seriesName: "Border-Gavaskar T20 Challenge",
  format: "T20",
  status: "live",
  source: "simulator",
  category: "international",
  venue: "MCG, Melbourne",
  statusText: "LIVE BALL-BY-BALL • INDIA VS AUSTRALIA",
  target: 186,
  isDemo: true,
  currentInnings: 1,
  teamA: {
    name: "India",
    shortName: "IND",
    score: "0/0",
    overs: "0.0",
  },
  teamB: {
    name: "Australia",
    shortName: "AUS",
    score: "185/6",
    overs: "20.0",
  },
};

export const CATALOG_MATCHES: CatalogMatch[] = [
  {
    id: "eng-sa-t20-2",
    title: "England vs South Africa",
    shortTitle: "ENG vs SA",
    seriesName: "England Tour of South Africa • 2nd T20I",
    format: "T20",
    status: "live",
    category: "international",
    venue: "Wanderers, Johannesburg",
    statusText: "SOUTH AFRICA NEED 42 RUNS IN 24 BALLS",
    target: 178,
    teamA: { name: "England", shortName: "ENG", score: "177/6", overs: "20.0" },
    teamB: { name: "South Africa", shortName: "SA", score: "136/4", overs: "16.0" },
  },
  {
    id: "mi-csk-league",
    title: "Mumbai Indians vs Chennai Super Kings",
    shortTitle: "MI vs CSK",
    seriesName: "Premier T20 League • Match 14",
    format: "T20",
    status: "live",
    category: "league",
    venue: "Wankhede Stadium, Mumbai",
    statusText: "CSK REQUIRE 28 RUNS FROM 16 BALLS",
    target: 196,
    teamA: { name: "Mumbai Indians", shortName: "MI", score: "195/5", overs: "20.0" },
    teamB: { name: "Chennai Super Kings", shortName: "CSK", score: "168/4", overs: "17.2" },
  },
  {
    id: "indw-ausw-odi",
    title: "India Women vs Australia Women",
    shortTitle: "IND-W vs AUS-W",
    seriesName: "Women's ODI Championship • 3rd ODI",
    format: "ODI",
    status: "upcoming",
    category: "women",
    venue: "M. Chinnaswamy Stadium, Bengaluru",
    startTime: "2026-12-22T09:00:00Z",
    statusText: "STARTS TOMORROW • 2:30 PM IST",
    countdown: [
      { value: "18", label: "HRS" },
      { value: "24", label: "MIN" },
      { value: "10", label: "SEC" },
    ],
    teamA: { name: "India Women", shortName: "IND-W" },
    teamB: { name: "Australia Women", shortName: "AUS-W" },
  },
  {
    id: "nz-pak-t20",
    title: "New Zealand vs Pakistan",
    shortTitle: "NZ vs PAK",
    seriesName: "Tri-Nation T20 Series • Final",
    format: "T20",
    status: "upcoming",
    category: "international",
    venue: "Eden Park, Auckland",
    startTime: "2026-12-23T06:00:00Z",
    statusText: "TOSS 30 MIN BEFORE START",
    countdown: [
      { value: "01", label: "DAY" },
      { value: "14", label: "HRS" },
      { value: "40", label: "MIN" },
    ],
    teamA: { name: "New Zealand", shortName: "NZ" },
    teamB: { name: "Pakistan", shortName: "PAK" },
  },
  {
    id: "mum-kar-ranji",
    title: "Mumbai vs Karnataka",
    shortTitle: "MUM vs KAR",
    seriesName: "Domestic Four-Day Cup • Quarter Final",
    format: "TEST",
    status: "upcoming",
    category: "domestic",
    venue: "Brabourne Stadium, Mumbai",
    startTime: "2026-12-24T04:00:00Z",
    statusText: "DAY 1 STARTS 9:30 AM IST",
    countdown: [
      { value: "02", label: "DAY" },
      { value: "12", label: "HRS" },
      { value: "15", label: "MIN" },
    ],
    teamA: { name: "Mumbai", shortName: "MUM" },
    teamB: { name: "Karnataka", shortName: "KAR" },
  },
  {
    id: "ind-nz-result",
    title: "India vs New Zealand",
    shortTitle: "IND vs NZ",
    seriesName: "Champions ODI Series • Final",
    format: "ODI",
    status: "completed",
    category: "international",
    venue: "Narendra Modi Stadium, Ahmedabad",
    statusText: "INDIA WON BY 5 WICKETS",
    playerOfTheMatch: "V. Kohli — 94* (86)",
    teamA: { name: "New Zealand", shortName: "NZ", score: "268/8", overs: "50.0" },
    teamB: { name: "India", shortName: "IND", score: "271/5", overs: "47.4" },
  },
  {
    id: "rcb-kkr-result",
    title: "Royal Challengers vs Knight Riders",
    shortTitle: "RCB vs KKR",
    seriesName: "Premier T20 League • Match 11",
    format: "T20",
    status: "completed",
    category: "league",
    venue: "Eden Gardens, Kolkata",
    statusText: "KNIGHT RIDERS WON BY 14 RUNS",
    playerOfTheMatch: "S. Narine — 61 (29) & 2/24",
    teamA: { name: "Knight Riders", shortName: "KKR", score: "204/7", overs: "20.0" },
    teamB: { name: "Royal Challengers", shortName: "RCB", score: "190/8", overs: "20.0" },
  },
];

export const MOCK_OPPONENT_INNINGS: TeamInningsCard = {
  teamName: "Australia",
  shortName: "AUS",
  score: "185/6",
  overs: "20.0",
  runRate: "9.25",
  batting: [
    {
      name: "T. Head",
      runs: 52,
      ballsFaced: 31,
      fours: 6,
      sixes: 3,
      strikeRate: 167.74,
      isOut: true,
      dismissalText: "c & b J. Bumrah",
    },
    {
      name: "M. Marsh",
      runs: 34,
      ballsFaced: 26,
      fours: 4,
      sixes: 1,
      strikeRate: 130.77,
      isOut: true,
      dismissalText: "lbw b A. Patel",
    },
    {
      name: "G. Maxwell",
      runs: 41,
      ballsFaced: 24,
      fours: 3,
      sixes: 3,
      strikeRate: 170.83,
      isOut: true,
      dismissalText: "b K. Yadav",
    },
    {
      name: "J. Inglis",
      runs: 28,
      ballsFaced: 20,
      fours: 2,
      sixes: 1,
      strikeRate: 140.0,
      isOut: false,
      dismissalText: "not out",
    },
    {
      name: "M. Stoinis",
      runs: 18,
      ballsFaced: 14,
      fours: 2,
      sixes: 0,
      strikeRate: 128.57,
      isOut: true,
      dismissalText: "caught b H. Pandya",
    },
  ],
  yetToBat: ["P. Cummins", "M. Starc", "A. Zampa", "J. Hazlewood"],
  extras: { total: 12, wides: 6, noBalls: 1, byes: 2, legByes: 3, penalties: 0 },
  fallOfWickets: [
    { wicketNumber: 1, score: 68, overs: "7.2", batter: "T. Head", bowler: "J. Bumrah", wicketType: "caught", seq: 0 },
    { wicketNumber: 2, score: 94, overs: "10.5", batter: "M. Marsh", bowler: "A. Patel", wicketType: "lbw", seq: 0 },
    { wicketNumber: 3, score: 145, overs: "15.4", batter: "G. Maxwell", bowler: "K. Yadav", wicketType: "bowled", seq: 0 },
    { wicketNumber: 4, score: 171, overs: "18.3", batter: "M. Stoinis", bowler: "H. Pandya", wicketType: "caught", seq: 0 },
  ],
  bowling: [
    { name: "J. Bumrah", legalBalls: 24, overs: "4.0", maidens: 0, runsConceded: 26, wickets: 2, economy: 6.5 },
    { name: "A. Singh", legalBalls: 24, overs: "4.0", maidens: 0, runsConceded: 39, wickets: 1, economy: 9.75 },
    { name: "A. Patel", legalBalls: 24, overs: "4.0", maidens: 0, runsConceded: 31, wickets: 1, economy: 7.75 },
    { name: "K. Yadav", legalBalls: 24, overs: "4.0", maidens: 0, runsConceded: 38, wickets: 1, economy: 9.5 },
    { name: "H. Pandya", legalBalls: 24, overs: "4.0", maidens: 0, runsConceded: 46, wickets: 1, economy: 11.5 },
  ],
};

export const DEMO_YET_TO_BAT = [
  "R. Pant",
  "H. Pandya",
  "R. Jadeja",
  "A. Patel",
  "J. Bumrah",
  "A. Singh",
];

export const CATALOG_SERIES: Series[] = [
  {
    id: "bgt-t20",
    name: "Border-Gavaskar T20 Challenge",
    shortName: "IND vs AUS",
    category: "international",
    startDate: "2026-12-18",
    endDate: "2026-12-28",
    matchCount: 5,
    status: "live",
    hostCountry: "Australia",
    formats: ["T20"],
  },
  {
    id: "premier-t20",
    name: "Premier T20 League 2026",
    shortName: "PTL 2026",
    category: "league",
    startDate: "2026-12-01",
    endDate: "2027-01-15",
    matchCount: 42,
    status: "live",
    hostCountry: "India",
    formats: ["T20"],
  },
  {
    id: "womens-odi",
    name: "Women's ODI Championship",
    shortName: "W-ODI Champ",
    category: "women",
    startDate: "2026-12-15",
    endDate: "2026-12-26",
    matchCount: 3,
    status: "upcoming",
    hostCountry: "India",
    formats: ["ODI"],
  },
  {
    id: "domestic-cup",
    name: "Domestic Four-Day Cup",
    shortName: "DFD Cup",
    category: "domestic",
    startDate: "2026-11-10",
    endDate: "2027-01-05",
    matchCount: 16,
    status: "live",
    hostCountry: "India",
    formats: ["TEST"],
  },
];

export const CATALOG_TEAMS: Team[] = [
  { id: "ind", name: "India", shortName: "IND", code: "IN", accentColor: "#2563EB", isInternational: true },
  { id: "aus", name: "Australia", shortName: "AUS", code: "AU", accentColor: "#D9A441", isInternational: true },
  { id: "eng", name: "England", shortName: "ENG", code: "EN", accentColor: "#E51937", isInternational: true },
  { id: "sa", name: "South Africa", shortName: "SA", code: "ZA", accentColor: "#008A3D", isInternational: true },
  { id: "nz", name: "New Zealand", shortName: "NZ", code: "NZ", accentColor: "#0F141E", isInternational: true },
  { id: "pak", name: "Pakistan", shortName: "PAK", code: "PK", accentColor: "#007532", isInternational: true },
  { id: "mi", name: "Mumbai Indians", shortName: "MI", code: "MI", accentColor: "#1D3557", isInternational: false },
  { id: "csk", name: "Chennai Super Kings", shortName: "CSK", code: "CSK", accentColor: "#D9A441", isInternational: false },
];

export const CATALOG_PLAYERS: PlayerProfile[] = [
  { id: "vk", name: "Virat Kohli", shortName: "V. Kohli", teamId: "ind", teamName: "India", role: "batter", battingStyle: "Right-hand bat" },
  { id: "rs", name: "Rohit Sharma", shortName: "R. Sharma", teamId: "ind", teamName: "India", role: "batter", battingStyle: "Right-hand bat" },
  { id: "jb", name: "Jasprit Bumrah", shortName: "J. Bumrah", teamId: "ind", teamName: "India", role: "bowler", bowlingStyle: "Right-arm fast" },
  { id: "th", name: "Travis Head", shortName: "T. Head", teamId: "aus", teamName: "Australia", role: "all_rounder", battingStyle: "Left-hand bat" },
  { id: "ms", name: "Mitchell Starc", shortName: "M. Starc", teamId: "aus", teamName: "Australia", role: "bowler", bowlingStyle: "Left-arm fast" },
  { id: "pc", name: "Pat Cummins", shortName: "P. Cummins", teamId: "aus", teamName: "Australia", role: "bowler", bowlingStyle: "Right-arm fast" },
  { id: "sp", name: "Smriti Mandhana", shortName: "S. Mandhana", teamId: "ind", teamName: "India Women", role: "batter", battingStyle: "Left-hand bat" },
  { id: "hp", name: "Hardik Pandya", shortName: "H. Pandya", teamId: "mi", teamName: "Mumbai Indians", role: "all_rounder", battingStyle: "Right-hand bat" },
];

function normalizeTeamField(
  rawTeam: unknown,
  fallbackName: string
): { name: string; shortName: string; score?: string; overs?: string } {
  if (rawTeam && typeof rawTeam === "object") {
    const obj = rawTeam as Record<string, unknown>;
    const name = typeof obj.name === "string" && obj.name ? obj.name : fallbackName;
    const shortName =
      typeof obj.shortName === "string" && obj.shortName
        ? obj.shortName
        : name.slice(0, 3).toUpperCase();
    return {
      name,
      shortName,
      score: typeof obj.score === "string" ? obj.score : undefined,
      overs: typeof obj.overs === "string" ? obj.overs : undefined,
    };
  }
  if (typeof rawTeam === "string" && rawTeam.trim()) {
    return {
      name: rawTeam,
      shortName: rawTeam.slice(0, 3).toUpperCase(),
    };
  }
  return { name: fallbackName, shortName: fallbackName.slice(0, 3).toUpperCase() };
}

export function mergeWithDemoMatch(apiMatches: MatchSummary[]): CatalogMatch[] {
  const byId = new Map<string, CatalogMatch>();

  // Always seed the guaranteed demo simulator match first
  byId.set(DEMO_MATCH.id, { ...DEMO_MATCH, source: "simulator" });

  for (const rawEntry of apiMatches) {
    const raw = rawEntry as unknown as Record<string, unknown>;
    const id = typeof raw.id === "string" ? raw.id : "";
    if (!id) continue;

    const source =
      typeof raw.source === "string" && raw.source.trim()
        ? raw.source
        : id === DEMO_MATCH.id
          ? "simulator"
          : undefined;

    const teamA = normalizeTeamField(
      raw.teamA ?? raw.team_a,
      id === DEMO_MATCH.id ? DEMO_MATCH.teamA.name : "Team A"
    );
    const teamB = normalizeTeamField(
      raw.teamB ?? raw.team_b,
      id === DEMO_MATCH.id ? DEMO_MATCH.teamB.name : "Team B"
    );

    if (id === DEMO_MATCH.id) {
      byId.set(DEMO_MATCH.id, {
        ...DEMO_MATCH,
        ...rawEntry,
        source: "simulator",
        category: "international",
        isDemo: true,
        status: "live",
        teamA: { ...DEMO_MATCH.teamA, ...teamA },
        teamB: { ...DEMO_MATCH.teamB, ...teamB },
      });
    } else {
      const normalizedStatus =
        raw.status === "upcoming" || raw.status === "completed" || raw.status === "abandoned"
          ? raw.status
          : "live";
      byId.set(id, {
        ...rawEntry,
        id,
        title:
          typeof raw.title === "string" && raw.title
            ? raw.title
            : `${teamA.name} vs ${teamB.name}`,
        status: normalizedStatus,
        source,
        category: "international",
        teamA,
        teamB,
      });
    }
  }

  for (const mock of CATALOG_MATCHES) {
    if (!byId.has(mock.id)) {
      byId.set(mock.id, mock);
    }
  }

  const all = Array.from(byId.values());
  // Keep demo pinned to the very top, followed by real live_api feeds
  return all.sort((a, b) => {
    if (a.id === "demo") return -1;
    if (b.id === "demo") return 1;
    const aLiveApi = a.source === "live_api" ? 0 : 1;
    const bLiveApi = b.source === "live_api" ? 0 : 1;
    return aLiveApi - bLiveApi;
  });
}

export function findCatalogMatchById(id: string): CatalogMatch {
  if (id === "demo") return DEMO_MATCH;
  const found = CATALOG_MATCHES.find((m) => m.id === id);
  if (found) return found;
  return {
    ...DEMO_MATCH,
    id,
    title: `Match ${id.toUpperCase()}`,
    shortTitle: id.toUpperCase(),
    isDemo: false,
  };
}
