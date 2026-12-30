import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The order of the homepage's sections was written in the code. It is now a
// sortable list, `homeOrder`, in sections-visibility and in its versions, so
// that another order can be tried in a draft.
//
// Existing rows, versions included, get the order the page already has: the
// field would otherwise open empty in the admin. The enum lists the sections
// in that order, and Payload numbers the rows of such a list from 1. `down`
// loses the chosen order only.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_sections_visibility_home_order" AS ENUM('projects', 'experience', 'education', 'skills', 'about', 'journal', 'testimonials', 'contact');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  CREATE TABLE IF NOT EXISTS "sections_visibility_home_order" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_sections_visibility_home_order",
    "id" serial PRIMARY KEY NOT NULL
  );
  DO $$ BEGIN
    ALTER TABLE "sections_visibility_home_order" ADD CONSTRAINT "sections_visibility_home_order_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sections_visibility"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "sections_visibility_home_order_order_idx" ON "sections_visibility_home_order" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "sections_visibility_home_order_parent_idx" ON "sections_visibility_home_order" USING btree ("parent_id");
  INSERT INTO "sections_visibility_home_order" ("order", "parent_id", "value")
    SELECT section."position", parent."id", section."key"
    FROM "sections_visibility" parent
    CROSS JOIN unnest(enum_range(NULL::"enum_sections_visibility_home_order")) WITH ORDINALITY AS section("key", "position")
    WHERE NOT EXISTS (SELECT 1 FROM "sections_visibility_home_order" existing WHERE existing."parent_id" = parent."id")
    ORDER BY parent."id", section."position";
  DO $$ BEGIN
    CREATE TYPE "public"."enum__sections_visibility_v_version_home_order" AS ENUM('projects', 'experience', 'education', 'skills', 'about', 'journal', 'testimonials', 'contact');
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  CREATE TABLE IF NOT EXISTS "_sections_visibility_v_version_home_order" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum__sections_visibility_v_version_home_order",
    "id" serial PRIMARY KEY NOT NULL
  );
  DO $$ BEGIN
    ALTER TABLE "_sections_visibility_v_version_home_order" ADD CONSTRAINT "_sections_visibility_v_version_home_order_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_sections_visibility_v"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION
    WHEN duplicate_object THEN null;
  END $$;
  CREATE INDEX IF NOT EXISTS "_sections_visibility_v_version_home_order_order_idx" ON "_sections_visibility_v_version_home_order" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "_sections_visibility_v_version_home_order_parent_idx" ON "_sections_visibility_v_version_home_order" USING btree ("parent_id");
  INSERT INTO "_sections_visibility_v_version_home_order" ("order", "parent_id", "value")
    SELECT section."position", parent."id", section."key"
    FROM "_sections_visibility_v" parent
    CROSS JOIN unnest(enum_range(NULL::"enum__sections_visibility_v_version_home_order")) WITH ORDINALITY AS section("key", "position")
    WHERE NOT EXISTS (SELECT 1 FROM "_sections_visibility_v_version_home_order" existing WHERE existing."parent_id" = parent."id")
    ORDER BY parent."id", section."position";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "sections_visibility_home_order";
  DROP TABLE IF EXISTS "_sections_visibility_v_version_home_order";
  DROP TYPE IF EXISTS "public"."enum_sections_visibility_home_order";
  DROP TYPE IF EXISTS "public"."enum__sections_visibility_v_version_home_order";`)
}
