-- Default deny. Supabase exposes the public schema through its Data API, and the publishable key
-- is visible in the browser. With row level security on and no policies, that key reads nothing.
-- The app itself reaches these tables only from the server, through DATABASE_URL.
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_context" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "learning_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pedagogy_profile" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "game_progress" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "review_cards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_dialect_check" CHECK ("target_dialect" = 'pt-PT');--> statement-breakpoint
ALTER TABLE "pedagogy_profile" ADD CONSTRAINT "scaffolding_range_check" CHECK ("scaffolding_level" BETWEEN 1 AND 5);--> statement-breakpoint
-- On Supabase, deleting an account deletes the learner's data. Skipped on the local dev database.
DO $$ BEGIN
  IF to_regclass('auth.users') IS NOT NULL THEN
    ALTER TABLE "users" ADD CONSTRAINT "users_auth_fk" FOREIGN KEY ("id") REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
