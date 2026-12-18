import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Payload 3.94.1 backports long index and foreign key names to 3.x
// (payloadcms/payload#19372): a name longer than Postgres' 63-character limit
// is no longer cut off, it is shortened and suffixed with a hash. The only
// name that long here is the foreign key from the settings versions'
// background photos to `media`. It is renamed by dropping and re-adding it
// with the same definition: no column or row changes, so no backfill.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_settings_v_version_theme_background_photos" DROP CONSTRAINT IF EXISTS "_settings_v_version_theme_background_photos_photo_id_media_id_f";
  DO $$ BEGIN
   ALTER TABLE "_settings_v_version_theme_background_photos" ADD CONSTRAINT "_settings_v_version_theme_background_photos_photo_i_542836c4_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_settings_v_version_theme_background_photos" DROP CONSTRAINT IF EXISTS "_settings_v_version_theme_background_photos_photo_i_542836c4_fk";
  DO $$ BEGIN
   ALTER TABLE "_settings_v_version_theme_background_photos" ADD CONSTRAINT "_settings_v_version_theme_background_photos_photo_id_media_id_f" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION
   WHEN duplicate_object THEN null;
  END $$;`)
}
