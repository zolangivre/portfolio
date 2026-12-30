import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// A project or a journal entry can give its page a colour of its own, from the
// palette of the settings: an `accent_color` select on both collections, and in
// their versions, so that it can be tried in a draft.
//
// No default and no data: empty means "the colour of the site", so nothing
// changes until a colour is picked in the admin. `down` loses those choices
// only.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_projects_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum__projects_v_version_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum_journal_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  DO $$ BEGIN
    CREATE TYPE "public"."enum__journal_v_version_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "accent_color" "enum_projects_accent_color";
  ALTER TABLE "_projects_v" ADD COLUMN IF NOT EXISTS "version_accent_color" "enum__projects_v_version_accent_color";
  ALTER TABLE "journal" ADD COLUMN IF NOT EXISTS "accent_color" "enum_journal_accent_color";
  ALTER TABLE "_journal_v" ADD COLUMN IF NOT EXISTS "version_accent_color" "enum__journal_v_version_accent_color";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "projects" DROP COLUMN IF EXISTS "accent_color";
  ALTER TABLE "_projects_v" DROP COLUMN IF EXISTS "version_accent_color";
  ALTER TABLE "journal" DROP COLUMN IF EXISTS "accent_color";
  ALTER TABLE "_journal_v" DROP COLUMN IF EXISTS "version_accent_color";
  DROP TYPE IF EXISTS "public"."enum_projects_accent_color";
  DROP TYPE IF EXISTS "public"."enum__projects_v_version_accent_color";
  DROP TYPE IF EXISTS "public"."enum_journal_accent_color";
  DROP TYPE IF EXISTS "public"."enum__journal_v_version_accent_color";`)
}
