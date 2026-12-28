import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The contact card had an email and two links, and nothing on where its owner
// is. `location` is a city and how far they'd move, typed per language, so it
// lives in the locales table of the contact global and of its versions. The
// availability and the CV shown beside it stay on the hero.
//
// Existing rows start empty: the card shows no city until one is typed in the
// admin. `down` loses that text and nothing else.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "contact_locales" ADD COLUMN IF NOT EXISTS "location" varchar;
  ALTER TABLE "_contact_v_locales" ADD COLUMN IF NOT EXISTS "version_location" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "contact_locales" DROP COLUMN IF EXISTS "location";
  ALTER TABLE "_contact_v_locales" DROP COLUMN IF EXISTS "version_location";`)
}
