import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Four colours join the palette, taken from the projects themselves: the orange
// of PatateProd, the brown of Dominique Memmi's site, the red and the yellow of
// the FestivAWIn logo. The palette is one list for the settings (primary and
// secondary colour) and for the colour of a page, hence eight enums, versions
// included.
//
// Nothing changes on the site until one of them is picked in the admin. Postgres
// can't drop an enum value, so `down` rebuilds each type, after moving what used
// a new colour to its closest older one.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TYPE "public"."enum_settings_theme_primary_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum_settings_theme_primary_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum_settings_theme_primary_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum_settings_theme_primary_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum_settings_theme_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum_settings_theme_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum_settings_theme_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum_settings_theme_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum__settings_v_version_theme_primary_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum__settings_v_version_theme_primary_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum__settings_v_version_theme_primary_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum__settings_v_version_theme_primary_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum__settings_v_version_theme_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum__settings_v_version_theme_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum__settings_v_version_theme_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum__settings_v_version_theme_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum_projects_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum_projects_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum_projects_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum_projects_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum__projects_v_version_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum__projects_v_version_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum__projects_v_version_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum__projects_v_version_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum_journal_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum_journal_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum_journal_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum_journal_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';
  ALTER TYPE "public"."enum__journal_v_version_accent_color" ADD VALUE IF NOT EXISTS 'tangerine' BEFORE 'coral';
  ALTER TYPE "public"."enum__journal_v_version_accent_color" ADD VALUE IF NOT EXISTS 'vermilion' BEFORE 'red';
  ALTER TYPE "public"."enum__journal_v_version_accent_color" ADD VALUE IF NOT EXISTS 'mustard' BEFORE 'slate';
  ALTER TYPE "public"."enum__journal_v_version_accent_color" ADD VALUE IF NOT EXISTS 'cocoa' BEFORE 'slate';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "settings" ALTER COLUMN "theme_primary_color" DROP DEFAULT;
  ALTER TABLE "settings" ALTER COLUMN "theme_primary_color" SET DATA TYPE text;
  UPDATE "settings" SET "theme_primary_color" = CASE "theme_primary_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "theme_primary_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum_settings_theme_primary_color";
  CREATE TYPE "public"."enum_settings_theme_primary_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "settings" ALTER COLUMN "theme_primary_color" SET DATA TYPE "public"."enum_settings_theme_primary_color" USING "theme_primary_color"::"public"."enum_settings_theme_primary_color";
  ALTER TABLE "settings" ALTER COLUMN "theme_primary_color" SET DEFAULT 'orange';
  ALTER TABLE "settings" ALTER COLUMN "theme_accent_color" SET DATA TYPE text;
  UPDATE "settings" SET "theme_accent_color" = CASE "theme_accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "theme_accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum_settings_theme_accent_color";
  CREATE TYPE "public"."enum_settings_theme_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "settings" ALTER COLUMN "theme_accent_color" SET DATA TYPE "public"."enum_settings_theme_accent_color" USING "theme_accent_color"::"public"."enum_settings_theme_accent_color";
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_primary_color" DROP DEFAULT;
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_primary_color" SET DATA TYPE text;
  UPDATE "_settings_v" SET "version_theme_primary_color" = CASE "version_theme_primary_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "version_theme_primary_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum__settings_v_version_theme_primary_color";
  CREATE TYPE "public"."enum__settings_v_version_theme_primary_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_primary_color" SET DATA TYPE "public"."enum__settings_v_version_theme_primary_color" USING "version_theme_primary_color"::"public"."enum__settings_v_version_theme_primary_color";
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_primary_color" SET DEFAULT 'orange';
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_accent_color" SET DATA TYPE text;
  UPDATE "_settings_v" SET "version_theme_accent_color" = CASE "version_theme_accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "version_theme_accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum__settings_v_version_theme_accent_color";
  CREATE TYPE "public"."enum__settings_v_version_theme_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "_settings_v" ALTER COLUMN "version_theme_accent_color" SET DATA TYPE "public"."enum__settings_v_version_theme_accent_color" USING "version_theme_accent_color"::"public"."enum__settings_v_version_theme_accent_color";
  ALTER TABLE "projects" ALTER COLUMN "accent_color" SET DATA TYPE text;
  UPDATE "projects" SET "accent_color" = CASE "accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum_projects_accent_color";
  CREATE TYPE "public"."enum_projects_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "projects" ALTER COLUMN "accent_color" SET DATA TYPE "public"."enum_projects_accent_color" USING "accent_color"::"public"."enum_projects_accent_color";
  ALTER TABLE "_projects_v" ALTER COLUMN "version_accent_color" SET DATA TYPE text;
  UPDATE "_projects_v" SET "version_accent_color" = CASE "version_accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "version_accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum__projects_v_version_accent_color";
  CREATE TYPE "public"."enum__projects_v_version_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "_projects_v" ALTER COLUMN "version_accent_color" SET DATA TYPE "public"."enum__projects_v_version_accent_color" USING "version_accent_color"::"public"."enum__projects_v_version_accent_color";
  ALTER TABLE "journal" ALTER COLUMN "accent_color" SET DATA TYPE text;
  UPDATE "journal" SET "accent_color" = CASE "accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum_journal_accent_color";
  CREATE TYPE "public"."enum_journal_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "journal" ALTER COLUMN "accent_color" SET DATA TYPE "public"."enum_journal_accent_color" USING "accent_color"::"public"."enum_journal_accent_color";
  ALTER TABLE "_journal_v" ALTER COLUMN "version_accent_color" SET DATA TYPE text;
  UPDATE "_journal_v" SET "version_accent_color" = CASE "version_accent_color" WHEN 'tangerine' THEN 'orange' WHEN 'vermilion' THEN 'red' WHEN 'mustard' THEN 'yellow' ELSE 'gold' END WHERE "version_accent_color" IN ('tangerine', 'vermilion', 'mustard', 'cocoa');
  DROP TYPE "public"."enum__journal_v_version_accent_color";
  CREATE TYPE "public"."enum__journal_v_version_accent_color" AS ENUM('orange', 'coral', 'red', 'crimson', 'rose', 'pink', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal', 'mint', 'emerald', 'green', 'lime', 'olive', 'gold', 'amber', 'yellow', 'slate', 'gray', 'neutral');
  ALTER TABLE "_journal_v" ALTER COLUMN "version_accent_color" SET DATA TYPE "public"."enum__journal_v_version_accent_color" USING "version_accent_color"::"public"."enum__journal_v_version_accent_color";`)
}
