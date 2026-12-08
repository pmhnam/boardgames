CREATE TABLE "game_visibility" (
	"game_type" text PRIMARY KEY NOT NULL,
	"hidden" boolean NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "game_visibility" ADD CONSTRAINT "game_visibility_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;