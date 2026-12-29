import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Plan 012, lighter media. Two additions, both empty on existing rows:
//
// - `media` gets three named image sizes (w480, w960, w1440): the smaller
//   copies Payload now generates at upload, which the next/image loader picks
//   from (src/lib/mediaVariants.ts). Images uploaded earlier have none until
//   scripts/backfill-media-variants.ts fills them in; until then the site
//   serves the main file, as before.
// - `videos` gets a `poster`, an image from `media` shown before playback.
//   Deleting the image clears the poster rather than the video.
//
// Nothing is dropped or moved, so `down` loses only what was added: the
// variants' rows (the files stay in R2) and the posters' links.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_url" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_width" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_height" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w480_filename" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_url" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_width" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_height" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w960_filename" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_url" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_width" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_height" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "sizes_w1440_filename" varchar;
  ALTER TABLE "videos" ADD COLUMN IF NOT EXISTS "poster_id" integer;
  DO $$ BEGIN
   ALTER TABLE "videos" ADD CONSTRAINT "videos_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "media_sizes_w480_sizes_w480_filename_idx" ON "media" USING btree ("sizes_w480_filename");
  CREATE INDEX IF NOT EXISTS "media_sizes_w960_sizes_w960_filename_idx" ON "media" USING btree ("sizes_w960_filename");
  CREATE INDEX IF NOT EXISTS "media_sizes_w1440_sizes_w1440_filename_idx" ON "media" USING btree ("sizes_w1440_filename");
  CREATE INDEX IF NOT EXISTS "videos_poster_idx" ON "videos" USING btree ("poster_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "videos_poster_idx";
  ALTER TABLE "videos" DROP CONSTRAINT IF EXISTS "videos_poster_id_media_id_fk";
  ALTER TABLE "videos" DROP COLUMN IF EXISTS "poster_id";
  DROP INDEX IF EXISTS "media_sizes_w480_sizes_w480_filename_idx";
  DROP INDEX IF EXISTS "media_sizes_w960_sizes_w960_filename_idx";
  DROP INDEX IF EXISTS "media_sizes_w1440_sizes_w1440_filename_idx";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_url";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_width";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_height";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_mime_type";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_filesize";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w480_filename";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_url";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_width";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_height";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_mime_type";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_filesize";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w960_filename";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_url";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_width";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_height";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_mime_type";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_filesize";
  ALTER TABLE "media" DROP COLUMN IF EXISTS "sizes_w1440_filename";`)
}
