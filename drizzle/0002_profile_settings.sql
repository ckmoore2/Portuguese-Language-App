ALTER TABLE "users" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "save_tutor_notes" boolean DEFAULT true NOT NULL;