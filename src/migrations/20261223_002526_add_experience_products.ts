import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The products built during an experience were only named in its description,
// folded by default: seeing that two of them are on the App Store and Google
// Play took a click. They become a `products` array on experiences (name,
// logo, one-line summary per locale, store and website links), shown under the
// company.
//
// Four tables: the array and its localized summary, then the same two for the
// versions. `name` and `summary` are required by the config but nullable here,
// since a draft can be saved without them.
//
// Nothing is moved: the products are typed in the admin. `down` therefore
// loses the ones entered since, while the descriptions stay as they are.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE IF NOT EXISTS "experiences_products" (
	"_order" integer NOT NULL,
	"_parent_id" integer NOT NULL,
	"id" varchar PRIMARY KEY NOT NULL,
	"name" varchar,
	"logo_id" integer,
	"app_store" varchar,
	"google_play" varchar,
	"website" varchar
);
  CREATE TABLE IF NOT EXISTS "experiences_products_locales" (
	"summary" varchar,
	"id" serial PRIMARY KEY NOT NULL,
	"_locale" "_locales" NOT NULL,
	"_parent_id" varchar NOT NULL
);
  CREATE TABLE IF NOT EXISTS "_experiences_v_version_products" (
	"_order" integer NOT NULL,
	"_parent_id" integer NOT NULL,
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar,
	"logo_id" integer,
	"app_store" varchar,
	"google_play" varchar,
	"website" varchar,
	"_uuid" varchar
);
  CREATE TABLE IF NOT EXISTS "_experiences_v_version_products_locales" (
	"summary" varchar,
	"id" serial PRIMARY KEY NOT NULL,
	"_locale" "_locales" NOT NULL,
	"_parent_id" integer NOT NULL
);
  DO $$ BEGIN
    ALTER TABLE "experiences_products" ADD CONSTRAINT "experiences_products_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "experiences_products" ADD CONSTRAINT "experiences_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "experiences_products_locales" ADD CONSTRAINT "experiences_products_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."experiences_products"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "_experiences_v_version_products" ADD CONSTRAINT "_experiences_v_version_products_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "_experiences_v_version_products" ADD CONSTRAINT "_experiences_v_version_products_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "_experiences_v_version_products_locales" ADD CONSTRAINT "_experiences_v_version_products_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_experiences_v_version_products"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "experiences_products_order_idx" ON "experiences_products" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "experiences_products_parent_id_idx" ON "experiences_products" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "experiences_products_logo_idx" ON "experiences_products" USING btree ("logo_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "experiences_products_locales_locale_parent_id_unique" ON "experiences_products_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX IF NOT EXISTS "experiences_products_locales_parent_id_idx" ON "experiences_products_locales" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_experiences_v_version_products_order_idx" ON "_experiences_v_version_products" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_experiences_v_version_products_parent_id_idx" ON "_experiences_v_version_products" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_experiences_v_version_products_logo_idx" ON "_experiences_v_version_products" USING btree ("logo_id");
  CREATE UNIQUE INDEX IF NOT EXISTS "_experiences_v_version_products_locales_locale_parent_id_uni" ON "_experiences_v_version_products_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX IF NOT EXISTS "_experiences_v_version_products_locales_parent_id_idx" ON "_experiences_v_version_products_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "_experiences_v_version_products_locales";
  DROP TABLE IF EXISTS "_experiences_v_version_products";
  DROP TABLE IF EXISTS "experiences_products_locales";
  DROP TABLE IF EXISTS "experiences_products";`)
}
