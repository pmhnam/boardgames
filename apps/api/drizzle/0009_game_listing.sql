ALTER TABLE "game_visibility" ALTER COLUMN "hidden" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "game_visibility" ADD COLUMN "position" integer;--> statement-breakpoint
ALTER TABLE "game_visibility" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "game_visibility" ADD COLUMN "description_vi" text;--> statement-breakpoint
ALTER TABLE "game_visibility" ADD COLUMN "description_en" text;--> statement-breakpoint
ALTER TABLE "game_visibility" ADD COLUMN "autoplay_enabled" boolean DEFAULT true NOT NULL;