import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The contact form's limit was a single site-wide ceiling: ten messages in ten
// minutes, every visitor together, so one visitor sending ten messages locked
// the form for everyone. It now counts per visitor first, and keeps a higher
// site-wide ceiling as a backstop (src/lib/queries/messages.ts).
//
// Telling visitors apart takes `sender_key` on `messages`: a keyed hash of the
// visitor's address that changes every day (src/lib/contactClient.ts), never
// the address itself. Indexed, since the limit filters on it on every
// submission. Existing messages keep it empty: they count against the
// site-wide ceiling only.
//
// Nothing is moved, so `down` loses only the keys, which matter for ten
// minutes after each message.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "sender_key" varchar;
  CREATE INDEX IF NOT EXISTS "messages_sender_key_idx" ON "messages" USING btree ("sender_key");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX IF EXISTS "messages_sender_key_idx";
  ALTER TABLE "messages" DROP COLUMN IF EXISTS "sender_key";`)
}
