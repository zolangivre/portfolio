import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The eyebrow, title and intro of /projects were in the code: changing them took
// a deployment. They become a `projectsPage` group of sections-content, one text
// per locale, and in its versions, so that they can be tried in a draft.
//
// Nothing to fill in: an empty column keeps the site's own text, the one the
// page already shows. `down` only loses the texts entered since.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "sections_content_locales" ADD COLUMN IF NOT EXISTS "projects_page_eyebrow" varchar;
  ALTER TABLE "sections_content_locales" ADD COLUMN IF NOT EXISTS "projects_page_title" varchar;
  ALTER TABLE "sections_content_locales" ADD COLUMN IF NOT EXISTS "projects_page_description" varchar;
  ALTER TABLE "_sections_content_v_locales" ADD COLUMN IF NOT EXISTS "version_projects_page_eyebrow" varchar;
  ALTER TABLE "_sections_content_v_locales" ADD COLUMN IF NOT EXISTS "version_projects_page_title" varchar;
  ALTER TABLE "_sections_content_v_locales" ADD COLUMN IF NOT EXISTS "version_projects_page_description" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "sections_content_locales" DROP COLUMN IF EXISTS "projects_page_eyebrow";
  ALTER TABLE "sections_content_locales" DROP COLUMN IF EXISTS "projects_page_title";
  ALTER TABLE "sections_content_locales" DROP COLUMN IF EXISTS "projects_page_description";
  ALTER TABLE "_sections_content_v_locales" DROP COLUMN IF EXISTS "version_projects_page_eyebrow";
  ALTER TABLE "_sections_content_v_locales" DROP COLUMN IF EXISTS "version_projects_page_title";
  ALTER TABLE "_sections_content_v_locales" DROP COLUMN IF EXISTS "version_projects_page_description";`)
}
