import type { MatchFormat } from "@/types/contract";
import type {
  NewsArticle,
  PlayerRole,
  PointsTableRow,
  RankingRow,
  Series,
  StoryReel,
  StreamItem,
  TeamProfile,
} from "@/types/catalog";
import {
  CATALOG_MATCHES,
  DEMO_MATCH,
  type CatalogMatch,
} from "./catalogData";

export interface SeriesDetailData extends Series {
  titleHolder: string;
  host: string;
  formatLabel: string;
  prizePool: string;
  playerOfTheSeries?: {
    playerId: string;
    name: string;
    teamShortName: string;
    summary: string;
  };
  participatingTeamIds: string[];
  matches: CatalogMatch[];
  squads: Record<
    MatchFormat,
    {
      teamId: string;
      teamName: string;
      shortName: string;
      players: { id: string; name: string; role: PlayerRole }[];
    }[]
  >;
  pointsTable: PointsTableRow[];
  stats: {
    mostRuns: { playerId: string; name: string; team: string; value: string; sub: string }[];
    mostWickets: { playerId: string; name: string; team: string; value: string; sub: string }[];
    highestScore: { playerId: string; name: string; team: string; value: string; sub: string }[];
    bestFigures: { playerId: string; name: string; team: string; value: string; sub: string }[];
  };
}

export interface ExtendedTeamProfile extends TeamProfile {
  isParticipating?: boolean;
  supportStaff: { name: string; role: string }[];
  formatStats: Record<
    MatchFormat,
    { matches: number; won: number; lost: number; winRate: string; highestTotal: string }
  >;
  playerIds: string[];
}

export interface ExtendedPlayerProfile {
  id: string;
  name: string;
  shortName: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  born: string;
  birthPlace: string;
  jerseyNumber: number;
  height: string;
  bio: string;
  rankings: Partial<Record<MatchFormat, number>>;
  featuredTeamIds: string[];
  careerStats: Record<
    MatchFormat,
    {
      batting: {
        matches: number;
        innings: number;
        runs: number;
        average: string;
        strikeRate: string;
        highScore: string;
        hundreds: number;
        fifties: number;
      };
      bowling: {
        innings: number;
        wickets: number;
        economy: string;
        average: string;
        best: string;
      };
    }
  >;
}

export type RankingGender = "men" | "women";
export type RankingCategory = "teams" | "batting" | "bowling" | "all_rounders";

export interface ExtendedRankingRow extends RankingRow {
  gender: RankingGender;
  matches?: number;
  points?: number;
}

export interface StreamingTour {
  id: string;
  name: string;
  shortName: string;
  accentColor: string;
  liveCount: number;
  seriesId: string;
}

export const SHOWCASE_TEAMS: ExtendedTeamProfile[] = [
  {
    id: "ind",
    name: "India",
    shortName: "IND",
    code: "IN",
    accentColor: "#2563EB",
    isInternational: true,
    isParticipating: true,
    ranking: { ODI: 1, T20: 1, TEST: 2 },
    captain: "Rohit Sharma",
    coach: "G. Gambhir",
    homeGround: "Narendra Modi Stadium, Ahmedabad",
    recentForm: ["W", "W", "L", "W", "W"],
    squadSize: 15,
    supportStaff: [
      { name: "G. Gambhir", role: "Head Coach" },
      { name: "M. Morkel", role: "Bowling Coach" },
      { name: "A. Nayar", role: "Assistant Coach" },
    ],
    formatStats: {
      ODI: { matches: 1054, won: 562, lost: 443, winRate: "55.9%", highestTotal: "418/5" },
      T20: { matches: 242, won: 162, lost: 71, winRate: "69.5%", highestTotal: "297/6" },
      TEST: { matches: 589, won: 181, lost: 184, winRate: "49.6%", highestTotal: "759/7d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["vk", "rs", "hp", "jb", "sg"],
  },
  {
    id: "aus",
    name: "Australia",
    shortName: "AUS",
    code: "AU",
    accentColor: "#D9A441",
    isInternational: true,
    isParticipating: true,
    ranking: { ODI: 2, T20: 2, TEST: 1 },
    captain: "Pat Cummins",
    coach: "A. McDonald",
    homeGround: "Melbourne Cricket Ground",
    recentForm: ["W", "L", "W", "W", "L"],
    squadSize: 15,
    supportStaff: [
      { name: "A. McDonald", role: "Head Coach" },
      { name: "D. Vettori", role: "Assistant Coach" },
      { name: "M. Di Venuto", role: "Batting Coach" },
    ],
    formatStats: {
      ODI: { matches: 1009, won: 614, lost: 350, winRate: "63.7%", highestTotal: "434/4" },
      T20: { matches: 203, won: 112, lost: 84, winRate: "57.1%", highestTotal: "263/3" },
      TEST: { matches: 874, won: 418, lost: 234, winRate: "64.1%", highestTotal: "758/8d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["th", "ms", "pc", "gm"],
  },
  {
    id: "eng",
    name: "England",
    shortName: "ENG",
    code: "EN",
    accentColor: "#E51937",
    isInternational: true,
    isParticipating: true,
    ranking: { ODI: 5, T20: 3, TEST: 4 },
    captain: "Jos Buttler",
    coach: "B. McCullum",
    homeGround: "Lord's, London",
    recentForm: ["W", "L", "W", "L", "W"],
    squadSize: 15,
    supportStaff: [
      { name: "B. McCullum", role: "Head Coach" },
      { name: "M. Trescothick", role: "Batting Coach" },
    ],
    formatStats: {
      ODI: { matches: 804, won: 403, lost: 361, winRate: "52.7%", highestTotal: "498/4" },
      T20: { matches: 199, won: 105, lost: 86, winRate: "55.0%", highestTotal: "267/3" },
      TEST: { matches: 1083, won: 398, lost: 329, winRate: "54.7%", highestTotal: "903/7d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["jbu", "jb"],
  },
  {
    id: "sa",
    name: "South Africa",
    shortName: "SA",
    code: "ZA",
    accentColor: "#008A3D",
    isInternational: true,
    isParticipating: true,
    ranking: { ODI: 4, T20: 4, TEST: 3 },
    captain: "Temba Bavuma",
    coach: "R. Walter",
    homeGround: "Wanderers, Johannesburg",
    recentForm: ["W", "W", "W", "L", "W"],
    squadSize: 15,
    supportStaff: [
      { name: "R. Walter", role: "White-ball Coach" },
      { name: "S. Conrad", role: "Red-ball Coach" },
    ],
    formatStats: {
      ODI: { matches: 678, won: 413, lost: 238, winRate: "63.4%", highestTotal: "439/2" },
      T20: { matches: 195, won: 108, lost: 84, winRate: "56.3%", highestTotal: "259/4" },
      TEST: { matches: 472, won: 186, lost: 161, winRate: "53.6%", highestTotal: "682/6d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["kr", "gm"],
  },
  {
    id: "nz",
    name: "New Zealand",
    shortName: "NZ",
    code: "NZ",
    accentColor: "#0F141E",
    isInternational: true,
    isParticipating: false,
    ranking: { ODI: 3, T20: 5, TEST: 5 },
    captain: "Mitchell Santner",
    coach: "G. Stead",
    homeGround: "Eden Park, Auckland",
    recentForm: ["L", "W", "W", "L", "W"],
    squadSize: 15,
    supportStaff: [{ name: "G. Stead", role: "Head Coach" }],
    formatStats: {
      ODI: { matches: 829, won: 382, lost: 397, winRate: "49.0%", highestTotal: "402/2" },
      T20: { matches: 225, won: 113, lost: 97, winRate: "53.8%", highestTotal: "254/5" },
      TEST: { matches: 476, won: 119, lost: 188, winRate: "38.8%", highestTotal: "715/6d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["kw"],
  },
  {
    id: "pak",
    name: "Pakistan",
    shortName: "PAK",
    code: "PK",
    accentColor: "#007532",
    isInternational: true,
    isParticipating: false,
    ranking: { ODI: 6, T20: 7, TEST: 7 },
    captain: "Mohammad Rizwan",
    coach: "A. Javed",
    homeGround: "Gaddafi Stadium, Lahore",
    recentForm: ["L", "W", "L", "W", "W"],
    squadSize: 15,
    supportStaff: [{ name: "A. Javed", role: "Head Coach" }],
    formatStats: {
      ODI: { matches: 974, won: 515, lost: 429, winRate: "54.5%", highestTotal: "399/1" },
      T20: { matches: 249, won: 143, lost: 96, winRate: "59.8%", highestTotal: "232/6" },
      TEST: { matches: 462, won: 150, lost: 145, winRate: "50.8%", highestTotal: "765/6d" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["ba"],
  },
  {
    id: "mi",
    name: "Mumbai Indians",
    shortName: "MI",
    code: "MI",
    accentColor: "#1D3557",
    isInternational: false,
    isParticipating: true,
    captain: "Hardik Pandya",
    coach: "M. Jayawardene",
    homeGround: "Wankhede Stadium, Mumbai",
    recentForm: ["W", "W", "L", "W", "L"],
    squadSize: 22,
    supportStaff: [{ name: "M. Jayawardene", role: "Head Coach" }],
    formatStats: {
      ODI: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T20: { matches: 261, won: 144, lost: 113, winRate: "56.0%", highestTotal: "246/5" },
      TEST: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["rs", "hp", "jb"],
  },
  {
    id: "csk",
    name: "Chennai Super Kings",
    shortName: "CSK",
    code: "CSK",
    accentColor: "#D9A441",
    isInternational: false,
    isParticipating: true,
    captain: "Ruturaj Gaikwad",
    coach: "S. Fleming",
    homeGround: "M. A. Chidambaram Stadium, Chennai",
    recentForm: ["W", "L", "W", "W", "W"],
    squadSize: 22,
    supportStaff: [{ name: "S. Fleming", role: "Head Coach" }],
    formatStats: {
      ODI: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T20: { matches: 239, won: 138, lost: 98, winRate: "58.5%", highestTotal: "246/5" },
      TEST: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["rg"],
  },
  {
    id: "rcb",
    name: "Royal Challengers",
    shortName: "RCB",
    code: "RCB",
    accentColor: "#B91C1C",
    isInternational: false,
    isParticipating: false,
    captain: "Rajat Patidar",
    coach: "A. Flower",
    homeGround: "M. Chinnaswamy Stadium, Bengaluru",
    recentForm: ["L", "W", "W", "L", "W"],
    squadSize: 22,
    supportStaff: [{ name: "A. Flower", role: "Head Coach" }],
    formatStats: {
      ODI: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T20: { matches: 256, won: 121, lost: 128, winRate: "48.6%", highestTotal: "263/5" },
      TEST: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
      T10: { matches: 0, won: 0, lost: 0, winRate: "—", highestTotal: "—" },
    },
    playerIds: ["vk"],
  },
];

export const SHOWCASE_PLAYERS: ExtendedPlayerProfile[] = [
  {
    id: "vk",
    name: "Virat Kohli",
    shortName: "V. Kohli",
    teamId: "ind",
    teamName: "India",
    teamShortName: "IND",
    role: "batter",
    battingStyle: "Right-hand bat",
    bowlingStyle: "Right-arm medium",
    born: "Nov 5, 1988",
    birthPlace: "Delhi, India",
    jerseyNumber: 18,
    height: "5 ft 9 in (175 cm)",
    bio: "Modern-era batting icon known for relentless chase mastery, elite fitness, and consistency across all formats of international cricket.",
    rankings: { ODI: 2, T20: 6, TEST: 7 },
    featuredTeamIds: ["ind", "rcb"],
    careerStats: {
      ODI: {
        batting: { matches: 295, innings: 283, runs: 13906, average: "58.18", strikeRate: "93.54", highScore: "183", hundreds: 50, fifties: 72 },
        bowling: { innings: 50, wickets: 5, economy: "6.22", average: "137.0", best: "1/13" },
      },
      T20: {
        batting: { matches: 125, innings: 117, runs: 4188, average: "48.69", strikeRate: "137.04", highScore: "122*", hundreds: 1, fifties: 38 },
        bowling: { innings: 13, wickets: 4, economy: "8.05", average: "51.0", best: "1/13" },
      },
      TEST: {
        batting: { matches: 123, innings: 210, runs: 9230, average: "46.85", strikeRate: "55.57", highScore: "254*", hundreds: 30, fifties: 31 },
        bowling: { innings: 11, wickets: 0, economy: "2.88", average: "—", best: "—" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "rs",
    name: "Rohit Sharma",
    shortName: "R. Sharma",
    teamId: "ind",
    teamName: "India",
    teamShortName: "IND",
    role: "batter",
    battingStyle: "Right-hand bat",
    bowlingStyle: "Right-arm off-break",
    born: "Apr 30, 1987",
    birthPlace: "Nagpur, India",
    jerseyNumber: 45,
    height: "5 ft 8 in (173 cm)",
    bio: "Explosive opening batter and championship-winning captain celebrated for effortless pull shots and record ODI double centuries.",
    rankings: { ODI: 1, T20: 11, TEST: 12 },
    featuredTeamIds: ["ind", "mi"],
    careerStats: {
      ODI: {
        batting: { matches: 268, innings: 260, runs: 10988, average: "49.27", strikeRate: "92.80", highScore: "264", hundreds: 32, fifties: 57 },
        bowling: { innings: 38, wickets: 9, economy: "5.22", average: "57.2", best: "2/27" },
      },
      T20: {
        batting: { matches: 159, innings: 151, runs: 4231, average: "32.05", strikeRate: "140.89", highScore: "121*", hundreds: 5, fifties: 32 },
        bowling: { innings: 9, wickets: 1, economy: "9.97", average: "113.0", best: "1/22" },
      },
      TEST: {
        batting: { matches: 67, innings: 116, runs: 4301, average: "40.57", strikeRate: "57.05", highScore: "212", hundreds: 12, fifties: 18 },
        bowling: { innings: 16, wickets: 2, economy: "3.56", average: "112.0", best: "1/26" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "jb",
    name: "Jasprit Bumrah",
    shortName: "J. Bumrah",
    teamId: "ind",
    teamName: "India",
    teamShortName: "IND",
    role: "bowler",
    battingStyle: "Right-hand bat",
    bowlingStyle: "Right-arm fast",
    born: "Dec 6, 1993",
    birthPlace: "Ahmedabad, India",
    jerseyNumber: 93,
    height: "5 ft 10 in (178 cm)",
    bio: "Premier death-overs and all-format fast bowler renowned for pinpoint yorkers, unorthodox action, and match-winning spells.",
    rankings: { ODI: 4, T20: 2, TEST: 1 },
    featuredTeamIds: ["ind", "mi"],
    careerStats: {
      ODI: {
        batting: { matches: 89, innings: 28, runs: 91, average: "7.58", strikeRate: "68.42", highScore: "16", hundreds: 0, fifties: 0 },
        bowling: { innings: 88, wickets: 149, economy: "4.59", average: "23.55", best: "6/19" },
      },
      T20: {
        batting: { matches: 70, innings: 8, runs: 8, average: "2.66", strikeRate: "61.53", highScore: "7", hundreds: 0, fifties: 0 },
        bowling: { innings: 69, wickets: 89, economy: "6.27", average: "17.74", best: "3/7" },
      },
      TEST: {
        batting: { matches: 45, innings: 69, runs: 332, average: "6.77", strikeRate: "58.14", highScore: "34*", hundreds: 0, fifties: 0 },
        bowling: { innings: 86, wickets: 205, economy: "2.76", average: "19.40", best: "6/27" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "hp",
    name: "Hardik Pandya",
    shortName: "H. Pandya",
    teamId: "ind",
    teamName: "India",
    teamShortName: "IND",
    role: "all_rounder",
    battingStyle: "Right-hand bat",
    bowlingStyle: "Right-arm fast-medium",
    born: "Oct 11, 1993",
    birthPlace: "Surat, India",
    jerseyNumber: 33,
    height: "6 ft 0 in (183 cm)",
    bio: "Dynamic pace-bowling all-rounder capable of turning white-ball games with towering sixes and clutch breakthroughs.",
    rankings: { ODI: 8, T20: 1, TEST: 24 },
    featuredTeamIds: ["ind", "mi"],
    careerStats: {
      ODI: {
        batting: { matches: 89, innings: 64, runs: 1796, average: "34.53", strikeRate: "110.95", highScore: "92*", hundreds: 0, fifties: 11 },
        bowling: { innings: 83, wickets: 87, economy: "5.55", average: "35.2", best: "4/24" },
      },
      T20: {
        batting: { matches: 109, innings: 86, runs: 1700, average: "27.86", strikeRate: "146.55", highScore: "71*", hundreds: 0, fifties: 4 },
        bowling: { innings: 98, wickets: 89, economy: "8.18", average: "26.4", best: "4/16" },
      },
      TEST: {
        batting: { matches: 11, innings: 18, runs: 532, average: "31.29", strikeRate: "73.88", highScore: "108", hundreds: 1, fifties: 4 },
        bowling: { innings: 19, wickets: 17, economy: "3.38", average: "31.05", best: "5/28" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "th",
    name: "Travis Head",
    shortName: "T. Head",
    teamId: "aus",
    teamName: "Australia",
    teamShortName: "AUS",
    role: "all_rounder",
    battingStyle: "Left-hand bat",
    bowlingStyle: "Right-arm off-break",
    born: "Dec 29, 1993",
    birthPlace: "Adelaide, Australia",
    jerseyNumber: 62,
    height: "5 ft 10 in (178 cm)",
    bio: "Fearless left-handed stroke-maker who dominates powerplays and thrives on big tournament finals.",
    rankings: { ODI: 5, T20: 1, TEST: 4 },
    featuredTeamIds: ["aus"],
    careerStats: {
      ODI: {
        batting: { matches: 71, innings: 68, runs: 2645, average: "44.08", strikeRate: "104.31", highScore: "154*", hundreds: 6, fifties: 16 },
        bowling: { innings: 31, wickets: 22, economy: "5.80", average: "42.3", best: "4/28" },
      },
      T20: {
        batting: { matches: 38, innings: 37, runs: 1093, average: "33.12", strikeRate: "160.49", highScore: "91", hundreds: 0, fifties: 5 },
        bowling: { innings: 6, wickets: 1, economy: "8.2", average: "41.0", best: "1/16" },
      },
      TEST: {
        batting: { matches: 54, innings: 91, runs: 3619, average: "42.57", strikeRate: "67.8", highScore: "175", hundreds: 9, fifties: 17 },
        bowling: { innings: 35, wickets: 14, economy: "3.31", average: "33.9", best: "4/10" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "pc",
    name: "Pat Cummins",
    shortName: "P. Cummins",
    teamId: "aus",
    teamName: "Australia",
    teamShortName: "AUS",
    role: "bowler",
    battingStyle: "Right-hand bat",
    bowlingStyle: "Right-arm fast",
    born: "May 8, 1993",
    birthPlace: "Westmead, Australia",
    jerseyNumber: 30,
    height: "6 ft 4 in (193 cm)",
    bio: "Composed Australian captain and tireless fast bowler delivering relentless accuracy and late-order grit.",
    rankings: { ODI: 7, T20: 14, TEST: 3 },
    featuredTeamIds: ["aus"],
    careerStats: {
      ODI: {
        batting: { matches: 88, innings: 52, runs: 487, average: "14.75", strikeRate: "76.8", highScore: "36*", hundreds: 0, fifties: 0 },
        bowling: { innings: 87, wickets: 141, economy: "5.22", average: "28.7", best: "5/70" },
      },
      T20: {
        batting: { matches: 57, innings: 25, runs: 158, average: "13.1", strikeRate: "114.4", highScore: "28", hundreds: 0, fifties: 0 },
        bowling: { innings: 57, wickets: 66, economy: "7.38", average: "24.8", best: "3/15" },
      },
      TEST: {
        batting: { matches: 67, innings: 99, runs: 1445, average: "17.4", strikeRate: "47.2", highScore: "64*", hundreds: 0, fifties: 3 },
        bowling: { innings: 124, wickets: 294, economy: "2.89", average: "22.5", best: "6/23" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
  {
    id: "ms",
    name: "Mitchell Starc",
    shortName: "M. Starc",
    teamId: "aus",
    teamName: "Australia",
    teamShortName: "AUS",
    role: "bowler",
    battingStyle: "Left-hand bat",
    bowlingStyle: "Left-arm fast",
    born: "Jan 30, 1990",
    birthPlace: "Baulkham Hills, Australia",
    jerseyNumber: 56,
    height: "6 ft 5 in (196 cm)",
    bio: "Lethal left-arm express bowler famed for swinging new-ball strikes and thunderous toe-crushing yorkers.",
    rankings: { ODI: 6, T20: 18, TEST: 9 },
    featuredTeamIds: ["aus"],
    careerStats: {
      ODI: {
        batting: { matches: 127, innings: 74, runs: 579, average: "12.06", strikeRate: "81.9", highScore: "52*", hundreds: 0, fifties: 1 },
        bowling: { innings: 126, wickets: 244, economy: "5.26", average: "23.4", best: "6/28" },
      },
      T20: {
        batting: { matches: 65, innings: 25, runs: 98, average: "9.8", strikeRate: "96.0", highScore: "14", hundreds: 0, fifties: 0 },
        bowling: { innings: 65, wickets: 79, economy: "7.74", average: "23.8", best: "4/20" },
      },
      TEST: {
        batting: { matches: 94, innings: 144, runs: 2210, average: "20.8", strikeRate: "58.2", highScore: "99", hundreds: 0, fifties: 10 },
        bowling: { innings: 180, wickets: 382, economy: "3.42", average: "27.6", best: "6/48" },
      },
      T10: {
        batting: { matches: 0, innings: 0, runs: 0, average: "—", strikeRate: "—", highScore: "—", hundreds: 0, fifties: 0 },
        bowling: { innings: 0, wickets: 0, economy: "—", average: "—", best: "—" },
      },
    },
  },
];

export const SHOWCASE_SERIES: SeriesDetailData[] = [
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
    host: "Australia (MCG, SCG, Perth)",
    titleHolder: "India (2025)",
    formatLabel: "5-Match T20I Series",
    prizePool: "$1.2M Series Purse",
    formats: ["T20"],
    playerOfTheSeries: {
      playerId: "vk",
      name: "Virat Kohli",
      teamShortName: "IND",
      summary: "214 runs @ 71.33 • SR 156.2",
    },
    participatingTeamIds: ["ind", "aus"],
    matches: [DEMO_MATCH, CATALOG_MATCHES[4]!],
    squads: {
      T20: [
        {
          teamId: "ind",
          teamName: "India",
          shortName: "IND",
          players: [
            { id: "rs", name: "Rohit Sharma", role: "batter" },
            { id: "vk", name: "Virat Kohli", role: "batter" },
            { id: "hp", name: "Hardik Pandya", role: "all_rounder" },
            { id: "jb", name: "Jasprit Bumrah", role: "bowler" },
          ],
        },
        {
          teamId: "aus",
          teamName: "Australia",
          shortName: "AUS",
          players: [
            { id: "th", name: "Travis Head", role: "all_rounder" },
            { id: "pc", name: "Pat Cummins", role: "bowler" },
            { id: "ms", name: "Mitchell Starc", role: "bowler" },
          ],
        },
      ],
      ODI: [],
      TEST: [],
      T10: [],
    },
    pointsTable: [
      { position: 1, teamId: "ind", teamName: "India", teamShortName: "IND", played: 3, won: 2, lost: 1, tied: 0, noResult: 0, points: 4, netRunRate: 1.18, qualified: true },
      { position: 2, teamId: "aus", teamName: "Australia", teamShortName: "AUS", played: 3, won: 1, lost: 2, tied: 0, noResult: 0, points: 2, netRunRate: -1.18 },
    ],
    stats: {
      mostRuns: [
        { playerId: "vk", name: "Virat Kohli", team: "IND", value: "214", sub: "3 Inns • SR 156.2" },
        { playerId: "th", name: "Travis Head", team: "AUS", value: "189", sub: "3 Inns • SR 164.3" },
        { playerId: "rs", name: "Rohit Sharma", team: "IND", value: "142", sub: "3 Inns • SR 149.5" },
      ],
      mostWickets: [
        { playerId: "jb", name: "Jasprit Bumrah", team: "IND", value: "7", sub: "Econ 6.12" },
        { playerId: "ms", name: "Mitchell Starc", team: "AUS", value: "6", sub: "Econ 7.80" },
        { playerId: "hp", name: "Hardik Pandya", team: "IND", value: "5", sub: "Econ 7.95" },
      ],
      highestScore: [
        { playerId: "vk", name: "Virat Kohli", team: "IND", value: "94*", sub: "vs AUS at MCG" },
        { playerId: "th", name: "Travis Head", team: "AUS", value: "88", sub: "vs IND at SCG" },
      ],
      bestFigures: [
        { playerId: "jb", name: "Jasprit Bumrah", team: "IND", value: "4/18", sub: "vs AUS at Perth" },
        { playerId: "ms", name: "Mitchell Starc", team: "AUS", value: "3/24", sub: "vs IND at MCG" },
      ],
    },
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
    host: "India (8 Venues)",
    titleHolder: "Mumbai Indians (2025)",
    formatLabel: "Franchise T20 League",
    prizePool: "$3.0M Championship Pool",
    formats: ["T20"],
    participatingTeamIds: ["mi", "csk", "rcb"],
    matches: [CATALOG_MATCHES[1]!, CATALOG_MATCHES[6]!],
    squads: {
      T20: [
        {
          teamId: "mi",
          teamName: "Mumbai Indians",
          shortName: "MI",
          players: [
            { id: "rs", name: "Rohit Sharma", role: "batter" },
            { id: "hp", name: "Hardik Pandya", role: "all_rounder" },
            { id: "jb", name: "Jasprit Bumrah", role: "bowler" },
          ],
        },
        {
          teamId: "csk",
          teamName: "Chennai Super Kings",
          shortName: "CSK",
          players: [{ id: "vk", name: "Virat Kohli", role: "batter" }],
        },
      ],
      ODI: [],
      TEST: [],
      T10: [],
    },
    pointsTable: [
      { position: 1, teamId: "mi", teamName: "Mumbai Indians", teamShortName: "MI", played: 6, won: 5, lost: 1, tied: 0, noResult: 0, points: 10, netRunRate: 1.42, qualified: true },
      { position: 2, teamId: "csk", teamName: "Chennai Super Kings", teamShortName: "CSK", played: 6, won: 4, lost: 2, tied: 0, noResult: 0, points: 8, netRunRate: 0.78, qualified: true },
      { position: 3, teamId: "rcb", teamName: "Royal Challengers", teamShortName: "RCB", played: 6, won: 2, lost: 4, tied: 0, noResult: 0, points: 4, netRunRate: -0.64 },
    ],
    stats: {
      mostRuns: [
        { playerId: "rs", name: "Rohit Sharma", team: "MI", value: "312", sub: "6 Inns • SR 152.1" },
        { playerId: "vk", name: "Virat Kohli", team: "RCB", value: "295", sub: "6 Inns • SR 143.8" },
      ],
      mostWickets: [
        { playerId: "jb", name: "Jasprit Bumrah", team: "MI", value: "12", sub: "Econ 6.45" },
        { playerId: "hp", name: "Hardik Pandya", team: "MI", value: "8", sub: "Econ 8.20" },
      ],
      highestScore: [
        { playerId: "rs", name: "Rohit Sharma", team: "MI", value: "102*", sub: "vs CSK at Wankhede" },
      ],
      bestFigures: [
        { playerId: "jb", name: "Jasprit Bumrah", team: "MI", value: "4/16", sub: "vs RCB at Bengaluru" },
      ],
    },
  },
  {
    id: "womens-odi",
    name: "Women's ODI Championship",
    shortName: "W-ODI Champ",
    category: "women",
    startDate: "2026-12-22",
    endDate: "2026-12-29",
    matchCount: 3,
    status: "upcoming",
    hostCountry: "India",
    host: "India (Bengaluru)",
    titleHolder: "Australia Women (2025)",
    formatLabel: "3-Match ODI Series",
    prizePool: "$500K Series Purse",
    formats: ["ODI"],
    participatingTeamIds: ["ind", "aus"],
    matches: [CATALOG_MATCHES[2]!],
    squads: { ODI: [], T20: [], TEST: [], T10: [] },
    pointsTable: [
      { position: 1, teamId: "ind", teamName: "India Women", teamShortName: "IND-W", played: 0, won: 0, lost: 0, tied: 0, noResult: 0, points: 0, netRunRate: 0 },
      { position: 2, teamId: "aus", teamName: "Australia Women", teamShortName: "AUS-W", played: 0, won: 0, lost: 0, tied: 0, noResult: 0, points: 0, netRunRate: 0 },
    ],
    stats: { mostRuns: [], mostWickets: [], highestScore: [], bestFigures: [] },
  },
  {
    id: "champions-odi-2026",
    name: "Champions ODI Series",
    shortName: "IND vs NZ",
    category: "international",
    startDate: "2026-11-10",
    endDate: "2026-11-28",
    matchCount: 3,
    status: "completed",
    hostCountry: "India",
    host: "India (Ahmedabad, Mumbai, Delhi)",
    titleHolder: "India (2026)",
    formatLabel: "3-Match ODI Series",
    prizePool: "$1.0M Series Purse",
    formats: ["ODI"],
    playerOfTheSeries: {
      playerId: "vk",
      name: "Virat Kohli",
      teamShortName: "IND",
      summary: "268 runs @ 89.33",
    },
    participatingTeamIds: ["ind", "nz"],
    matches: [CATALOG_MATCHES[5]!],
    squads: { ODI: [], T20: [], TEST: [], T10: [] },
    pointsTable: [
      { position: 1, teamId: "ind", teamName: "India", teamShortName: "IND", played: 3, won: 3, lost: 0, tied: 0, noResult: 0, points: 6, netRunRate: 1.65, qualified: true },
      { position: 2, teamId: "nz", teamName: "New Zealand", teamShortName: "NZ", played: 3, won: 0, lost: 3, tied: 0, noResult: 0, points: 0, netRunRate: -1.65 },
    ],
    stats: {
      mostRuns: [{ playerId: "vk", name: "Virat Kohli", team: "IND", value: "268", sub: "3 Inns • Avg 89.3" }],
      mostWickets: [{ playerId: "jb", name: "Jasprit Bumrah", team: "IND", value: "8", sub: "Econ 4.41" }],
      highestScore: [{ playerId: "vk", name: "Virat Kohli", team: "IND", value: "94*", sub: "Final at Ahmedabad" }],
      bestFigures: [{ playerId: "jb", name: "Jasprit Bumrah", team: "IND", value: "4/29", sub: "2nd ODI at Mumbai" }],
    },
  },
];

export const SHOWCASE_RANKINGS: ExtendedRankingRow[] = [
  // Men Teams
  { rank: 1, rating: 121, points: 4840, matches: 40, entityId: "ind", name: "India", teamShortName: "IND", format: "ODI", category: "teams", gender: "men" },
  { rank: 2, rating: 118, points: 4484, matches: 38, entityId: "aus", name: "Australia", teamShortName: "AUS", format: "ODI", category: "teams", gender: "men" },
  { rank: 3, rating: 109, points: 3924, matches: 36, entityId: "nz", name: "New Zealand", teamShortName: "NZ", format: "ODI", category: "teams", gender: "men" },
  { rank: 4, rating: 104, points: 3640, matches: 35, entityId: "sa", name: "South Africa", teamShortName: "SA", format: "ODI", category: "teams", gender: "men" },
  { rank: 1, rating: 268, points: 11256, matches: 42, entityId: "ind", name: "India", teamShortName: "IND", format: "T20", category: "teams", gender: "men" },
  { rank: 2, rating: 259, points: 9842, matches: 38, entityId: "aus", name: "Australia", teamShortName: "AUS", format: "T20", category: "teams", gender: "men" },
  { rank: 3, rating: 254, points: 9144, matches: 36, entityId: "eng", name: "England", teamShortName: "ENG", format: "T20", category: "teams", gender: "men" },
  { rank: 1, rating: 126, points: 4284, matches: 34, entityId: "aus", name: "Australia", teamShortName: "AUS", format: "TEST", category: "teams", gender: "men" },
  { rank: 2, rating: 121, points: 3872, matches: 32, entityId: "ind", name: "India", teamShortName: "IND", format: "TEST", category: "teams", gender: "men" },
  { rank: 3, rating: 111, points: 3330, matches: 30, entityId: "sa", name: "South Africa", teamShortName: "SA", format: "TEST", category: "teams", gender: "men" },

  // Men Batting
  { rank: 1, rating: 826, entityId: "rs", name: "Rohit Sharma", teamShortName: "IND", format: "ODI", category: "batting", gender: "men" },
  { rank: 2, rating: 814, entityId: "vk", name: "Virat Kohli", teamShortName: "IND", format: "ODI", category: "batting", gender: "men" },
  { rank: 3, rating: 785, entityId: "th", name: "Travis Head", teamShortName: "AUS", format: "ODI", category: "batting", gender: "men" },
  { rank: 1, rating: 855, entityId: "th", name: "Travis Head", teamShortName: "AUS", format: "T20", category: "batting", gender: "men" },
  { rank: 2, rating: 810, entityId: "vk", name: "Virat Kohli", teamShortName: "IND", format: "T20", category: "batting", gender: "men" },
  { rank: 3, rating: 792, entityId: "rs", name: "Rohit Sharma", teamShortName: "IND", format: "T20", category: "batting", gender: "men" },
  { rank: 1, rating: 878, entityId: "th", name: "Travis Head", teamShortName: "AUS", format: "TEST", category: "batting", gender: "men" },
  { rank: 2, rating: 842, entityId: "vk", name: "Virat Kohli", teamShortName: "IND", format: "TEST", category: "batting", gender: "men" },
  { rank: 3, rating: 811, entityId: "rs", name: "Rohit Sharma", teamShortName: "IND", format: "TEST", category: "batting", gender: "men" },

  // Men Bowling
  { rank: 1, rating: 718, entityId: "jb", name: "Jasprit Bumrah", teamShortName: "IND", format: "ODI", category: "bowling", gender: "men" },
  { rank: 2, rating: 699, entityId: "ms", name: "Mitchell Starc", teamShortName: "AUS", format: "ODI", category: "bowling", gender: "men" },
  { rank: 3, rating: 681, entityId: "pc", name: "Pat Cummins", teamShortName: "AUS", format: "ODI", category: "bowling", gender: "men" },
  { rank: 1, rating: 742, entityId: "jb", name: "Jasprit Bumrah", teamShortName: "IND", format: "T20", category: "bowling", gender: "men" },
  { rank: 2, rating: 706, entityId: "pc", name: "Pat Cummins", teamShortName: "AUS", format: "T20", category: "bowling", gender: "men" },
  { rank: 3, rating: 684, entityId: "ms", name: "Mitchell Starc", teamShortName: "AUS", format: "T20", category: "bowling", gender: "men" },
  { rank: 1, rating: 904, entityId: "jb", name: "Jasprit Bumrah", teamShortName: "IND", format: "TEST", category: "bowling", gender: "men" },
  { rank: 2, rating: 865, entityId: "pc", name: "Pat Cummins", teamShortName: "AUS", format: "TEST", category: "bowling", gender: "men" },
  { rank: 3, rating: 822, entityId: "ms", name: "Mitchell Starc", teamShortName: "AUS", format: "TEST", category: "bowling", gender: "men" },

  // Men All-Rounders
  { rank: 1, rating: 342, entityId: "hp", name: "Hardik Pandya", teamShortName: "IND", format: "ODI", category: "all_rounders", gender: "men" },
  { rank: 2, rating: 315, entityId: "th", name: "Travis Head", teamShortName: "AUS", format: "ODI", category: "all_rounders", gender: "men" },
  { rank: 1, rating: 264, entityId: "hp", name: "Hardik Pandya", teamShortName: "IND", format: "T20", category: "all_rounders", gender: "men" },
  { rank: 2, rating: 241, entityId: "th", name: "Travis Head", teamShortName: "AUS", format: "T20", category: "all_rounders", gender: "men" },
  { rank: 1, rating: 310, entityId: "pc", name: "Pat Cummins", teamShortName: "AUS", format: "TEST", category: "all_rounders", gender: "men" },
  { rank: 2, rating: 288, entityId: "hp", name: "Hardik Pandya", teamShortName: "IND", format: "TEST", category: "all_rounders", gender: "men" },

  // Women (ODI & T20)
  { rank: 1, rating: 158, points: 4424, matches: 28, entityId: "aus", name: "Australia Women", teamShortName: "AUS-W", format: "ODI", category: "teams", gender: "women" },
  { rank: 2, rating: 141, points: 3666, matches: 26, entityId: "ind", name: "India Women", teamShortName: "IND-W", format: "ODI", category: "teams", gender: "women" },
  { rank: 3, rating: 129, points: 3354, matches: 26, entityId: "eng", name: "England Women", teamShortName: "ENG-W", format: "ODI", category: "teams", gender: "women" },
  { rank: 1, rating: 294, points: 9408, matches: 32, entityId: "aus", name: "Australia Women", teamShortName: "AUS-W", format: "T20", category: "teams", gender: "women" },
  { rank: 2, rating: 279, points: 8649, matches: 31, entityId: "ind", name: "India Women", teamShortName: "IND-W", format: "T20", category: "teams", gender: "women" },
  { rank: 3, rating: 271, points: 8130, matches: 30, entityId: "eng", name: "England Women", teamShortName: "ENG-W", format: "T20", category: "teams", gender: "women" },
  { rank: 1, rating: 762, entityId: "sm", name: "Smriti Mandhana", teamShortName: "IND-W", format: "ODI", category: "batting", gender: "women" },
  { rank: 2, rating: 741, entityId: "lw", name: "Laura Wolvaardt", teamShortName: "SA-W", format: "ODI", category: "batting", gender: "women" },
  { rank: 3, rating: 728, entityId: "ep", name: "Ellyse Perry", teamShortName: "AUS-W", format: "ODI", category: "batting", gender: "women" },
  { rank: 1, rating: 774, entityId: "bm", name: "Beth Mooney", teamShortName: "AUS-W", format: "T20", category: "batting", gender: "women" },
  { rank: 2, rating: 752, entityId: "sm", name: "Smriti Mandhana", teamShortName: "IND-W", format: "T20", category: "batting", gender: "women" },
  { rank: 3, rating: 718, entityId: "ns", name: "Nat Sciver-Brunt", teamShortName: "ENG-W", format: "T20", category: "batting", gender: "women" },
  { rank: 1, rating: 735, entityId: "se", name: "Sophie Ecclestone", teamShortName: "ENG-W", format: "ODI", category: "bowling", gender: "women" },
  { rank: 2, rating: 699, entityId: "mg", name: "Megan Schutt", teamShortName: "AUS-W", format: "ODI", category: "bowling", gender: "women" },
  { rank: 1, rating: 760, entityId: "se", name: "Sophie Ecclestone", teamShortName: "ENG-W", format: "T20", category: "bowling", gender: "women" },
  { rank: 2, rating: 715, entityId: "rs-w", name: "Renuka Singh", teamShortName: "IND-W", format: "T20", category: "bowling", gender: "women" },
  { rank: 1, rating: 382, entityId: "ag", name: "Ashleigh Gardner", teamShortName: "AUS-W", format: "ODI", category: "all_rounders", gender: "women" },
  { rank: 2, rating: 365, entityId: "ns", name: "Nat Sciver-Brunt", teamShortName: "ENG-W", format: "ODI", category: "all_rounders", gender: "women" },
  { rank: 1, rating: 405, entityId: "hm", name: "Hayley Matthews", teamShortName: "WI-W", format: "T20", category: "all_rounders", gender: "women" },
  { rank: 2, rating: 390, entityId: "ag", name: "Ashleigh Gardner", teamShortName: "AUS-W", format: "T20", category: "all_rounders", gender: "women" },
];

export const SHOWCASE_STREAMS: StreamItem[] = [
  {
    id: "stream-demo",
    title: "India vs Australia — Ball-by-Ball Live Stream",
    subtitle: "Border-Gavaskar T20 Challenge • MCG",
    isLive: true,
    matchId: "demo",
    viewerCount: 48200,
    category: "live",
    publishedAt: "2026-12-21T14:00:00Z",
  },
  {
    id: "stream-eng-sa",
    title: "England vs South Africa • 2nd T20I",
    subtitle: "Wanderers, Johannesburg",
    isLive: true,
    matchId: "eng-sa-t20-2",
    viewerCount: 19450,
    category: "live",
    publishedAt: "2026-12-21T13:30:00Z",
  },
  {
    id: "stream-mi-csk",
    title: "Mumbai Indians vs Chennai Super Kings",
    subtitle: "Premier T20 League • Match 14",
    isLive: true,
    matchId: "mi-csk-league",
    viewerCount: 62100,
    category: "live",
    publishedAt: "2026-12-21T14:30:00Z",
  },
  {
    id: "stream-indw-ausw",
    title: "India Women vs Australia Women • 3rd ODI",
    subtitle: "Starts tomorrow • Bengaluru",
    isLive: false,
    matchId: "indw-ausw-odi",
    category: "live",
    publishedAt: "2026-12-22T09:00:00Z",
  },
  {
    id: "stream-nz-pak",
    title: "New Zealand vs Pakistan • Tri-Nation Final",
    subtitle: "Eden Park, Auckland",
    isLive: false,
    matchId: "nz-pak-t20",
    category: "live",
    publishedAt: "2026-12-23T06:00:00Z",
  },
];

export const STREAMING_TOURS: StreamingTour[] = [
  { id: "tour-bgt", name: "IND vs AUS", shortName: "BGT", accentColor: "#2563EB", liveCount: 1, seriesId: "bgt-t20" },
  { id: "tour-ptl", name: "Premier T20", shortName: "PTL", accentColor: "#008A3D", liveCount: 1, seriesId: "premier-t20" },
  { id: "tour-wodi", name: "W-ODI Cup", shortName: "WODI", accentColor: "#E51937", liveCount: 0, seriesId: "womens-odi" },
  { id: "tour-engsa", name: "ENG vs SA", shortName: "E-S", accentColor: "#1D3557", liveCount: 1, seriesId: "bgt-t20" },
  { id: "tour-champ", name: "Champions", shortName: "CHP", accentColor: "#D9A441", liveCount: 0, seriesId: "champions-odi-2026" },
];

export const SHOWCASE_NEWS: NewsArticle[] = [
  {
    id: "news-1",
    headline: "Kohli anchors chase clinic under lights at the MCG",
    summary: "A measured masterclass through the middle overs set up India's late acceleration against Australia's pace battery.",
    author: "R. Deshmukh",
    category: "Match Report",
    publishedAt: "2026-12-21T13:45:00Z",
    readTimeMinutes: 4,
    relatedMatchId: "demo",
  },
  {
    id: "news-2",
    headline: "Bumrah climbs back to No. 1 across two ICC formats",
    summary: "Back-to-back four-wicket hauls lift the spearhead past 900 rating points in Test cricket while holding top spot in T20Is.",
    author: "A. Chatterjee",
    category: "Rankings",
    publishedAt: "2026-12-21T11:20:00Z",
    readTimeMinutes: 3,
  },
  {
    id: "news-3",
    headline: "Premier T20 League playoffs race heats up after Match 14",
    summary: "Mumbai Indians extend their net run rate lead while Chennai Super Kings eye a decisive run-chase victory.",
    author: "S. Verma",
    category: "League",
    publishedAt: "2026-12-21T09:10:00Z",
    readTimeMinutes: 3,
    relatedSeriesId: "premier-t20",
  },
  {
    id: "news-4",
    headline: "Smriti Mandhana leads batting prep ahead of Bengaluru ODI",
    summary: "India Women sharpen powerplay tempo during net sessions before the series decider against Australia Women.",
    author: "M. Nair",
    category: "Women's Cricket",
    publishedAt: "2026-12-20T18:00:00Z",
    readTimeMinutes: 5,
    relatedSeriesId: "womens-odi",
  },
];

export const SHOWCASE_STORIES: StoryReel[] = [
  {
    id: "story-1",
    title: "MCG Thunder: 6 Off Starc",
    caption: "Watch the ball-by-ball buildup behind the biggest hit of the powerplay.",
    accentColor: "#008A3D",
    durationSeconds: 32,
    matchId: "demo",
    isNew: true,
    publishedAt: "2026-12-21T14:20:00Z",
  },
  {
    id: "story-2",
    title: "Inside Wankhede Chase",
    caption: "How MI and CSK are trading blow for blow in Match 14.",
    accentColor: "#1D3557",
    durationSeconds: 45,
    matchId: "mi-csk-league",
    isNew: true,
    publishedAt: "2026-12-21T13:55:00Z",
  },
  {
    id: "story-3",
    title: "Bumrah Yorker Lab",
    caption: "Breakdown of the seam angles that keep batters guessing at the death.",
    accentColor: "#E51937",
    durationSeconds: 28,
    matchId: "demo",
    isNew: false,
    publishedAt: "2026-12-21T12:15:00Z",
  },
  {
    id: "story-4",
    title: "Bengaluru Decider Prep",
    caption: "Scenes from India Women vs Australia Women training ahead of the 3rd ODI.",
    accentColor: "#2563EB",
    durationSeconds: 38,
    matchId: "indw-ausw-odi",
    isNew: true,
    publishedAt: "2026-12-21T10:30:00Z",
  },
];
