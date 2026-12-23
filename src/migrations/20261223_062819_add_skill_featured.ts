import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The skills section gave its forty-odd skills the same weight, so nothing
// said which ones matter. `featured` picks the few shown first, as large
// tiles; the others follow as small chips by category.
//
// Skills have no drafts, so there is no versions table to alter. Existing
// skills start unticked: the section shows only chips until some are chosen in
// the admin. `down` loses that choice and nothing else.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "skills" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "skills" DROP COLUMN IF EXISTS "featured";`)
}
