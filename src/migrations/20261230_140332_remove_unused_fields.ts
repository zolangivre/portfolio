import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Fields an editor could fill in that the site never read:
// - settings: `logo` (the header draws the initials) and `seo.defaultImage`
//   (every page has its own generated share card, which always wins);
// - hero: the SEO tab (the homepage takes its title and description from the
//   settings);
// - experiences and education: `currentlyWorking` / `currentlyStudying` (an
//   empty end date is what shows "Aujourd'hui");
// - companies and schools: `location` (the timeline shows the entry's own);
// - testimonials: `featured`;
// - technologies and categories: `slug`, required though no URL uses it.
//
// The values go with the columns. Zolan checked them on 2026-12-30: the
// locations are the same as the entries', the share image stays in the media.
// `down` brings the columns back, the locations from the entries and the slugs
// from the ids; the flags and the share image have to be set again.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "settings" DROP CONSTRAINT IF EXISTS "settings_logo_id_media_id_fk";
  ALTER TABLE "settings" DROP CONSTRAINT IF EXISTS "settings_seo_default_image_id_media_id_fk";
  ALTER TABLE "_settings_v" DROP CONSTRAINT IF EXISTS "_settings_v_version_logo_id_media_id_fk";
  ALTER TABLE "_settings_v" DROP CONSTRAINT IF EXISTS "_settings_v_version_seo_default_image_id_media_id_fk";
  ALTER TABLE "hero_locales" DROP CONSTRAINT IF EXISTS "hero_locales_meta_image_id_media_id_fk";
  ALTER TABLE "_hero_v_locales" DROP CONSTRAINT IF EXISTS "_hero_v_locales_version_meta_image_id_media_id_fk";
  DROP INDEX IF EXISTS "settings_logo_idx";
  DROP INDEX IF EXISTS "settings_seo_seo_default_image_idx";
  DROP INDEX IF EXISTS "_settings_v_version_version_logo_idx";
  DROP INDEX IF EXISTS "_settings_v_version_seo_version_seo_default_image_idx";
  DROP INDEX IF EXISTS "hero_meta_meta_image_idx";
  DROP INDEX IF EXISTS "_hero_v_version_meta_version_meta_image_idx";
  DROP INDEX IF EXISTS "testimonials_featured_idx";
  DROP INDEX IF EXISTS "technologies_slug_idx";
  DROP INDEX IF EXISTS "categories_slug_idx";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "logo_id";
  ALTER TABLE "settings" DROP COLUMN IF EXISTS "seo_default_image_id";
  ALTER TABLE "_settings_v" DROP COLUMN IF EXISTS "version_logo_id";
  ALTER TABLE "_settings_v" DROP COLUMN IF EXISTS "version_seo_default_image_id";
  ALTER TABLE "hero_locales" DROP COLUMN IF EXISTS "meta_title";
  ALTER TABLE "hero_locales" DROP COLUMN IF EXISTS "meta_description";
  ALTER TABLE "hero_locales" DROP COLUMN IF EXISTS "meta_image_id";
  ALTER TABLE "_hero_v_locales" DROP COLUMN IF EXISTS "version_meta_title";
  ALTER TABLE "_hero_v_locales" DROP COLUMN IF EXISTS "version_meta_description";
  ALTER TABLE "_hero_v_locales" DROP COLUMN IF EXISTS "version_meta_image_id";
  ALTER TABLE "experiences" DROP COLUMN IF EXISTS "currently_working";
  ALTER TABLE "_experiences_v" DROP COLUMN IF EXISTS "version_currently_working";
  ALTER TABLE "education" DROP COLUMN IF EXISTS "currently_studying";
  ALTER TABLE "_education_v" DROP COLUMN IF EXISTS "version_currently_studying";
  ALTER TABLE "companies_locales" DROP COLUMN IF EXISTS "location";
  ALTER TABLE "schools_locales" DROP COLUMN IF EXISTS "location";
  ALTER TABLE "testimonials" DROP COLUMN IF EXISTS "featured";
  ALTER TABLE "technologies" DROP COLUMN IF EXISTS "slug";
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "slug";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "settings" ADD COLUMN IF NOT EXISTS "logo_id" integer;
  ALTER TABLE "settings" ADD COLUMN IF NOT EXISTS "seo_default_image_id" integer;
  ALTER TABLE "_settings_v" ADD COLUMN IF NOT EXISTS "version_logo_id" integer;
  ALTER TABLE "_settings_v" ADD COLUMN IF NOT EXISTS "version_seo_default_image_id" integer;
  ALTER TABLE "hero_locales" ADD COLUMN IF NOT EXISTS "meta_title" varchar;
  ALTER TABLE "hero_locales" ADD COLUMN IF NOT EXISTS "meta_description" varchar;
  ALTER TABLE "hero_locales" ADD COLUMN IF NOT EXISTS "meta_image_id" integer;
  ALTER TABLE "_hero_v_locales" ADD COLUMN IF NOT EXISTS "version_meta_title" varchar;
  ALTER TABLE "_hero_v_locales" ADD COLUMN IF NOT EXISTS "version_meta_description" varchar;
  ALTER TABLE "_hero_v_locales" ADD COLUMN IF NOT EXISTS "version_meta_image_id" integer;
  ALTER TABLE "experiences" ADD COLUMN IF NOT EXISTS "currently_working" boolean DEFAULT false;
  ALTER TABLE "_experiences_v" ADD COLUMN IF NOT EXISTS "version_currently_working" boolean DEFAULT false;
  ALTER TABLE "education" ADD COLUMN IF NOT EXISTS "currently_studying" boolean DEFAULT false;
  ALTER TABLE "_education_v" ADD COLUMN IF NOT EXISTS "version_currently_studying" boolean DEFAULT false;
  ALTER TABLE "companies_locales" ADD COLUMN IF NOT EXISTS "location" varchar;
  ALTER TABLE "schools_locales" ADD COLUMN IF NOT EXISTS "location" varchar;
  ALTER TABLE "testimonials" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false;
  ALTER TABLE "technologies" ADD COLUMN IF NOT EXISTS "slug" varchar;
  ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "slug" varchar;

  UPDATE "companies_locales" AS target SET "location" = source."location"
    FROM (
      SELECT DISTINCT ON (e."company_id", l."_locale") e."company_id", l."_locale", l."location"
      FROM "experiences" e JOIN "experiences_locales" l ON l."_parent_id" = e."id"
      WHERE l."location" IS NOT NULL ORDER BY e."company_id", l."_locale", e."start_date" DESC
    ) AS source
    WHERE target."_parent_id" = source."company_id" AND target."_locale" = source."_locale";
  UPDATE "schools_locales" AS target SET "location" = source."location"
    FROM (
      SELECT DISTINCT ON (e."school_id", l."_locale") e."school_id", l."_locale", l."location"
      FROM "education" e JOIN "education_locales" l ON l."_parent_id" = e."id"
      WHERE l."location" IS NOT NULL ORDER BY e."school_id", l."_locale", e."start_date" DESC
    ) AS source
    WHERE target."_parent_id" = source."school_id" AND target."_locale" = source."_locale";
  UPDATE "technologies" SET "slug" = 'technology-' || "id" WHERE "slug" IS NULL;
  UPDATE "categories" SET "slug" = 'category-' || "id" WHERE "slug" IS NULL;
  ALTER TABLE "technologies" ALTER COLUMN "slug" SET NOT NULL;
  ALTER TABLE "categories" ALTER COLUMN "slug" SET NOT NULL;

  ALTER TABLE "settings" ADD CONSTRAINT "settings_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "settings" ADD CONSTRAINT "settings_seo_default_image_id_media_id_fk" FOREIGN KEY ("seo_default_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_settings_v" ADD CONSTRAINT "_settings_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_settings_v" ADD CONSTRAINT "_settings_v_version_seo_default_image_id_media_id_fk" FOREIGN KEY ("version_seo_default_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hero_locales" ADD CONSTRAINT "hero_locales_meta_image_id_media_id_fk" FOREIGN KEY ("meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hero_v_locales" ADD CONSTRAINT "_hero_v_locales_version_meta_image_id_media_id_fk" FOREIGN KEY ("version_meta_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX IF NOT EXISTS "settings_logo_idx" ON "settings" USING btree ("logo_id");
  CREATE INDEX IF NOT EXISTS "settings_seo_seo_default_image_idx" ON "settings" USING btree ("seo_default_image_id");
  CREATE INDEX IF NOT EXISTS "_settings_v_version_version_logo_idx" ON "_settings_v" USING btree ("version_logo_id");
  CREATE INDEX IF NOT EXISTS "_settings_v_version_seo_version_seo_default_image_idx" ON "_settings_v" USING btree ("version_seo_default_image_id");
  CREATE INDEX IF NOT EXISTS "hero_meta_meta_image_idx" ON "hero_locales" USING btree ("meta_image_id", "_locale");
  CREATE INDEX IF NOT EXISTS "_hero_v_version_meta_version_meta_image_idx" ON "_hero_v_locales" USING btree ("version_meta_image_id", "_locale");
  CREATE INDEX IF NOT EXISTS "testimonials_featured_idx" ON "testimonials" USING btree ("featured");
  CREATE UNIQUE INDEX IF NOT EXISTS "technologies_slug_idx" ON "technologies" USING btree ("slug");
  CREATE UNIQUE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories" USING btree ("slug");`)
}
