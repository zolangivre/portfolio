import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The skills section can be shown in several ways, from the tiles it has
// always had to pebbles you can throw. Which one is the owner's choice, beside
// the section's heading: a `layout` select in the `skills` group of
// sections-content, and in its versions, so that it can be tried in a draft.
//
// Existing rows get 'classic', the layout they already show: nothing changes
// on the site until another is picked. `down` loses that choice only.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_sections_content_skills_layout" AS ENUM('classic', 'featured', 'tatami', 'constellation', 'cards');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum__sections_content_v_version_skills_layout" AS ENUM('classic', 'featured', 'tatami', 'constellation', 'cards');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  ALTER TABLE "sections_content" ADD COLUMN IF NOT EXISTS "skills_layout" "enum_sections_content_skills_layout" DEFAULT 'classic';
  ALTER TABLE "_sections_content_v" ADD COLUMN IF NOT EXISTS "version_skills_layout" "enum__sections_content_v_version_skills_layout" DEFAULT 'classic';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "sections_content" DROP COLUMN IF EXISTS "skills_layout";
  ALTER TABLE "_sections_content_v" DROP COLUMN IF EXISTS "version_skills_layout";
  DROP TYPE IF EXISTS "public"."enum_sections_content_skills_layout";
  DROP TYPE IF EXISTS "public"."enum__sections_content_v_version_skills_layout";`)
}
