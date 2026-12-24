import { boolean, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uniqueIndex, uuid, vector } from "drizzle-orm/pg-core";
import type { CefrLevel, ContextCategory, EventType, MissionType, Region, StudyKind, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
import type { PlayState } from "@/lib/compete/engine";
import type { GameId, Leaver, MatchSettings } from "@/lib/compete/types";
import type { CompletedRound } from "@/lib/game/types";

/** 1024 fits both text-embedding-3-small (shortened) and Voyage's default size. */
export const EMBEDDING_DIMENSIONS = 1024;

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  /** Same value as auth.users.id in Supabase. */
  id: uuid("id").primaryKey(),
  nativeLanguage: text("native_language").notNull().default("en-US"),
  targetDialect: text("target_dialect").notNull().default("pt-PT"),
  selectedRegion: text("selected_region").$type<Region>().notNull(),
  cefrLevel: text("cefr_level").$type<CefrLevel>().notNull(),
  relocationTimeline: text("relocation_timeline").$type<Timeline>().notNull(),
  /** Optional. What the app calls the learner. */
  displayName: text("display_name"),
  /** Optional. Preset illustrated avatar id from AVATAR_IDS. */
  avatar: text("avatar"),
  /** Whether finished tutor conversations add to the learner's notes. */
  saveTutorNotes: boolean("save_tutor_notes").notNull().default(true),
  /** Decides when a day ends for streaks. Sent by the browser. */
  timeZone: text("time_zone").notNull().default("UTC"),
  /** Play money: never bought, sold or cashed out. */
  coins: integer("coins").notNull().default(100),
  createdAt,
});

const userId = () => uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" });

export const userContext = pgTable(
  "user_context",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    category: text("category").$type<ContextCategory>().notNull(),
    factText: text("fact_text").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
    /** Vectors from different models can't be compared, so each row remembers its model. */
    embeddingModel: text("embedding_model"),
    updatedAt,
  },
  (t) => [
    index("user_context_user_idx").on(t.userId),
    index("user_context_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

export const learningEvents = pgTable(
  "learning_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    eventType: text("event_type").$type<EventType>().notNull(),
    conceptTag: text("concept_tag").notNull(),
    userSnippet: text("user_snippet"),
    correctionOrNote: text("correction_or_note"),
    createdAt,
  },
  (t) => [index("learning_events_user_time_idx").on(t.userId, t.createdAt)],
);

export const pedagogyProfile = pgTable("pedagogy_profile", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  preferredStyle: text("preferred_style").$type<TeachingStyle>().notNull().default("examples"),
  /** 1 = little help, 5 = most help. */
  scaffoldingLevel: integer("scaffolding_level").notNull().default(4),
  activeWeaknesses: jsonb("active_weaknesses").$type<Weakness[]>().notNull().default([]),
  updatedAt,
});

export const gameProgress = pgTable(
  "game_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    missionType: text("mission_type").$type<MissionType>().notNull(),
    region: text("region").$type<Region>().notNull(),
    objectivesCompleted: jsonb("objectives_completed").$type<CompletedRound[]>().notNull(),
    /** 0–1. Null when every round was self-rated or skipped. */
    accuracyScore: real("accuracy_score"),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("game_progress_user_time_idx").on(t.userId, t.completedAt)],
);

/** One row per lesson, story or writing task. Never the text a learner wrote. */
export const studyResults = pgTable(
  "study_results",
  {
    userId: userId(),
    kind: text("kind").$type<StudyKind>().notNull(),
    itemId: text("item_id").notNull(),
    /** 0–1. Null for writing, which isn't graded. */
    best: real("best"),
    tries: integer("tries").notNull().default(1),
    updatedAt,
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.itemId] })],
);

/** Added to the original five tables: the queue behind spaced recall. */
export const reviewCards = pgTable(
  "review_cards",
  {
    userId: userId(),
    itemId: text("item_id").notNull(),
    intervalDays: integer("interval_days").notNull(),
    ease: doublePrecision("ease").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index("review_cards_due_idx").on(t.userId, t.dueAt)],
);

/** One row per learner per day, in the learner's own time zone. Feeds streaks, pods and the effort board. */
export const activityDays = pgTable(
  "activity_days",
  {
    userId: userId(),
    day: date("day").notNull(),
    visited: boolean("visited").notNull().default(false),
    speaking: integer("speaking").notNull().default(0),
    reading: integer("reading").notNull().default(0),
    cards: integer("cards").notNull().default(0),
    points: integer("points").notNull().default(0),
    /** A voice check-in was heard. The recording and its words are never stored. */
    spokeUp: boolean("spoke_up").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] }), index("activity_days_day_idx").on(t.day)],
);

export const badges = pgTable(
  "badges",
  { userId: userId(), badgeId: text("badge_id").notNull(), earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow() },
  (t) => [primaryKey({ columns: [t.userId, t.badgeId] })],
);

/** Exists only for learners who chose to compete. The name comes from a list, never from typing. */
export const players = pgTable("players", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull().unique(),
  rating: integer("rating").notNull().default(1000),
  tier: integer("tier").notNull().default(0),
  /** The week `tier` belongs to. Promotion is worked out when a later week begins. */
  tierWeek: date("tier_week").notNull(),
  /** Off keeps them out of leaderboards. People they play against still see their name. */
  listed: boolean("listed").notNull().default(true),
  createdAt,
});
const playerId = () => uuid("user_id").notNull().references(() => players.userId, { onDelete: "cascade" });

export const matches = pgTable(
  "matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    game: text("game").$type<GameId>().notNull(),
    settings: jsonb("settings").$type<MatchSettings>().notNull(),
    /** Settings as one string, so matchmaking can compare them. */
    settingsKey: text("settings_key").notNull(),
    size: integer("size").notNull(),
    ranked: boolean("ranked").notNull(),
    seed: integer("seed").notNull(),
    /** Set for matches between friends, who join with this code. */
    code: text("code").unique(),
    createdAt,
    closesAt: timestamp("closes_at", { withTimezone: true }).notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    /** Nameless results of players who left the games, so the others still get theirs. */
    leavers: jsonb("leavers").$type<Leaver[]>().notNull().default([]),
  },
  (t) => [index("matches_open_idx").on(t.settingsKey, t.settledAt), index("matches_closes_idx").on(t.closesAt)],
);

export const matchPlayers = pgTable(
  "match_players",
  {
    matchId: uuid("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    userId: playerId(),
    /** Holds the answers. Never send it to a browser; use viewOf(). */
    state: jsonb("state").$type<PlayState>(),
    score: integer("score").notNull().default(0),
    ms: integer("ms").notNull().default(0),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    place: integer("place"),
    ratingChange: integer("rating_change"),
    /** Id of a ready-made phrase in PHRASES. Players can't write to each other. */
    phrase: text("phrase"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.userId] }), index("match_players_user_idx").on(t.userId, t.joinedAt)],
);

export const leagueWeeks = pgTable(
  "league_weeks",
  { userId: playerId(), week: date("week").notNull(), tier: integer("tier").notNull(), points: integer("points").notNull().default(0) },
  (t) => [primaryKey({ columns: [t.userId, t.week] }), index("league_weeks_board_idx").on(t.week, t.tier, t.points)],
);

export const pods = pgTable("pods", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  /** Whether the shared streak also needs a voice check-in each day. */
  needsVoice: boolean("needs_voice").notNull().default(false),
  createdAt,
});

export const podMembers = pgTable(
  "pod_members",
  { podId: uuid("pod_id").notNull().references(() => pods.id, { onDelete: "cascade" }), userId: playerId(), joinedDay: date("joined_day").notNull() },
  (t) => [primaryKey({ columns: [t.podId, t.userId] }), uniqueIndex("pod_members_one_pod_idx").on(t.userId)],
);

/** The pod's relay story. A line that fails the check is stored without its text, so nobody else sees it. */
export const storyLines = pgTable(
  "story_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    podId: uuid("pod_id").notNull().references(() => pods.id, { onDelete: "cascade" }),
    userId: playerId(),
    story: integer("story").notNull(),
    text: text("text"),
    createdAt,
  },
  (t) => [index("story_lines_pod_idx").on(t.podId, t.story, t.createdAt)],
);

export const pledges = pgTable(
  "pledges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    startDay: date("start_day").notNull(),
    days: integer("days").notNull(),
    stake: integer("stake").notNull(),
    kept: boolean("kept"),
    payout: integer("payout"),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    createdAt,
  },
  (t) => [index("pledges_pool_idx").on(t.startDay, t.days, t.settledAt), index("pledges_user_idx").on(t.userId)],
);
