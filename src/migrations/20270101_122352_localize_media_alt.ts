import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The alt text of a file was the same on /fr and /en: a screen reader read
// French words on the English site. `alt` becomes localized on media and videos,
// which moves it from a column of each table to a row per locale.
//
// This one moves data. Every text is copied in both languages before the column
// goes, trash included, so the site reads exactly the same until the English
// texts are rewritten in the admin.
//
// `down` keeps the French text and loses the English one. A file described in
// English only takes that text: the column can't be empty.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "media_locales" (
	"alt" varchar NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"_locale" "_locales" NOT NULL,
	"_parent_id" integer NOT NULL
);
  CREATE TABLE IF NOT EXISTS "videos_locales" (
	"alt" varchar NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"_locale" "_locales" NOT NULL,
	"_parent_id" integer NOT NULL
);
  DO $$ BEGIN
    ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "videos_locales" ADD CONSTRAINT "videos_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE UNIQUE INDEX IF NOT EXISTS "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "videos_locales_locale_parent_id_unique" ON "videos_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX IF NOT EXISTS "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "videos_locales_parent_id_idx" ON "videos_locales" USING btree ("_parent_id");`)

  await db.execute(sql`
  INSERT INTO "media_locales" ("alt", "_locale", "_parent_id")
    SELECT "alt", "locale", "id" FROM "media" CROSS JOIN unnest(ARRAY['fr', 'en']::"_locales"[]) AS "locale"
    ON CONFLICT ("_locale", "_parent_id") DO NOTHING;
  INSERT INTO "videos_locales" ("alt", "_locale", "_parent_id")
    SELECT "alt", "locale", "id" FROM "videos" CROSS JOIN unnest(ARRAY['fr', 'en']::"_locales"[]) AS "locale"
    ON CONFLICT ("_locale", "_parent_id") DO NOTHING;`)

  await db.execute(sql`
  ALTER TABLE "media" DROP COLUMN IF EXISTS "alt";
  ALTER TABLE "videos" DROP COLUMN IF EXISTS "alt";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "alt" varchar;
  ALTER TABLE "videos" ADD COLUMN IF NOT EXISTS "alt" varchar;`)

  await db.execute(sql`
  UPDATE "media" SET "alt" = coalesce(
    (SELECT "alt" FROM "media_locales" WHERE "_parent_id" = "media"."id" AND "_locale" = 'fr'),
    (SELECT "alt" FROM "media_locales" WHERE "_parent_id" = "media"."id" AND "_locale" = 'en'),
    '');
  UPDATE "videos" SET "alt" = coalesce(
    (SELECT "alt" FROM "videos_locales" WHERE "_parent_id" = "videos"."id" AND "_locale" = 'fr'),
    (SELECT "alt" FROM "videos_locales" WHERE "_parent_id" = "videos"."id" AND "_locale" = 'en'),
    '');`)

  await db.execute(sql`
  ALTER TABLE "media" ALTER COLUMN "alt" SET NOT NULL;
  ALTER TABLE "videos" ALTER COLUMN "alt" SET NOT NULL;
  DROP TABLE IF EXISTS "media_locales";
  DROP TABLE IF EXISTS "videos_locales";`)
}
