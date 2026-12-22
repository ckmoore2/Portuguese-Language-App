import { boolean, doublePrecision, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uuid, vector } from "drizzle-orm/pg-core";
import type { CefrLevel, ContextCategory, EventType, MissionType, Region, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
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
  /** Whether finished tutor conversations add to the learner's notes. */
  saveTutorNotes: boolean("save_tutor_notes").notNull().default(true),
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
