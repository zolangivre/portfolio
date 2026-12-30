import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The settings offered a ring or a trail as the cursor, with no way to keep the
// system one. `none` is that third choice, on both enums: the settings and their
// versions.
//
// Nothing changes on the site until it is picked in the admin: `ring` stays the
// default. Postgres can't drop an enum value, so `down` rebuilds each type, after
// moving `none` back to `ring`.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_settings_theme_cursor_effect" ADD VALUE IF NOT EXISTS 'none';
  ALTER TYPE "public"."enum__settings_v_version_theme_cursor_effect" ADD VALUE IF NOT EXISTS 'none';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "settings" ALTER COLUMN "theme_cursor_effect" DROP DEFAULT;
  ALTER TABLE "settings" ALTER COLUMN "theme_cursor_effect" SET DATA TYPE text;
  UPDATE "settings" SET "theme_cursor_effect" = 'ring' WHERE "theme_cursor_effect" = 'none';
  DROP TYPE "public"."enum_settings_theme_cursor_effect";
  CREATE TYPE "public"."enum_settings_theme_cursor_effect" AS ENUM('ring', 'trail');
  ALTER TABLE "settings" ALTER COLUMN "theme_cursor_effect" SET DATA TYPE "public"."enum_settings_theme_cursor_effect" USING "theme_cursor_effect"::"public"."enum_settings_theme_cursor_effect";
  ALTER TABLE "settings" ALTER COLUMN "theme_cursor_effect" SET DEFAULT 'ring';
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_cursor_effect" DROP DEFAULT;
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_cursor_effect" SET DATA TYPE text;
  UPDATE "_settings_v" SET "version_theme_cursor_effect" = 'ring' WHERE "version_theme_cursor_effect" = 'none';
  DROP TYPE "public"."enum__settings_v_version_theme_cursor_effect";
  CREATE TYPE "public"."enum__settings_v_version_theme_cursor_effect" AS ENUM('ring', 'trail');
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_cursor_effect" SET DATA TYPE "public"."enum__settings_v_version_theme_cursor_effect" USING "version_theme_cursor_effect"::"public"."enum__settings_v_version_theme_cursor_effect";
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_cursor_effect" SET DEFAULT 'ring';`)
}
