import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The homepage shows the featured projects as large cards, one per row. They
// can now be shown as a grid too: a `layout` select in the `projects` group of
// sections-content, and in its versions, so that it can be tried in a draft.
//
// Existing rows get 'large', the layout they already show: nothing changes on
// the site until the grid is picked. `down` loses that choice only.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_sections_content_projects_layout" AS ENUM('large', 'grid');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum__sections_content_v_version_projects_layout" AS ENUM('large', 'grid');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  ALTER TABLE "sections_content" ADD COLUMN IF NOT EXISTS "projects_layout" "enum_sections_content_projects_layout" DEFAULT 'large';
  ALTER TABLE "_sections_content_v" ADD COLUMN IF NOT EXISTS "version_projects_layout" "enum__sections_content_v_version_projects_layout" DEFAULT 'large';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "sections_content" DROP COLUMN IF EXISTS "projects_layout";
  ALTER TABLE "_sections_content_v" DROP COLUMN IF EXISTS "version_projects_layout";
  DROP TYPE IF EXISTS "public"."enum_sections_content_projects_layout";
  DROP TYPE IF EXISTS "public"."enum__sections_content_v_version_projects_layout";`)
}
