CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TABLE "game_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"mission_type" text NOT NULL,
	"region" text NOT NULL,
	"objectives_completed" jsonb NOT NULL,
	"accuracy_score" real,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"concept_tag" text NOT NULL,
	"user_snippet" text,
	"correction_or_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pedagogy_profile" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"preferred_style" text DEFAULT 'examples' NOT NULL,
	"scaffolding_level" integer DEFAULT 4 NOT NULL,
	"active_weaknesses" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_cards" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"interval_days" integer NOT NULL,
	"ease" double precision NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	CONSTRAINT "review_cards_user_id_item_id_pk" PRIMARY KEY("user_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "user_context" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"category" text NOT NULL,
	"fact_text" text NOT NULL,
	"embedding" vector(1024),
	"embedding_model" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"native_language" text DEFAULT 'en-US' NOT NULL,
	"target_dialect" text DEFAULT 'pt-PT' NOT NULL,
	"selected_region" text NOT NULL,
	"cefr_level" text NOT NULL,
	"relocation_timeline" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_progress" ADD CONSTRAINT "game_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_events" ADD CONSTRAINT "learning_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedagogy_profile" ADD CONSTRAINT "pedagogy_profile_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_cards" ADD CONSTRAINT "review_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_context" ADD CONSTRAINT "user_context_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_progress_user_time_idx" ON "game_progress" USING btree ("user_id","completed_at");--> statement-breakpoint
CREATE INDEX "learning_events_user_time_idx" ON "learning_events" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "review_cards_due_idx" ON "review_cards" USING btree ("user_id","due_at");--> statement-breakpoint
CREATE INDEX "user_context_user_idx" ON "user_context" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_context_embedding_idx" ON "user_context" USING hnsw ("embedding" vector_cosine_ops);