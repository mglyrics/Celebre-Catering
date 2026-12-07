-- Safe, non-destructive migration for Celebre Catering
-- Target: public.bookings ("source" and "idempotencyKey")
-- Compatible with PostgreSQL (Supabase) & Prisma ORM
-- Preserves 100% of existing/historical bookings (including CLB-2026-5131), payments, factory orders (including FO-2026-109), and audit logs.
-- Historical bookings with unknown origin automatically receive 'غير محدد' without scanning or altering statusNotes.
-- Zero DROP, TRUNCATE, DELETE, UPDATE, or table recreation statements.

-- 1. Add source column non-destructively; all historical/existing bookings receive 'غير محدد'
ALTER TABLE "bookings"
  ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'غير محدد';

-- 1b. Guarantee DEFAULT is 'غير محدد' even if "source" already existed with a different default (metadata-only, touches 0 rows)
ALTER TABLE "bookings"
  ALTER COLUMN "source" SET DEFAULT 'غير محدد';

-- 2. Add nullable idempotencyKey column (NULL for all historical/existing bookings)
ALTER TABLE "bookings"
  ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;

-- 3. Create unique index compatible with Prisma @unique (PostgreSQL allows multiple NULL values cleanly)
CREATE UNIQUE INDEX IF NOT EXISTS "bookings_idempotencyKey_key"
  ON "bookings"("idempotencyKey");

-- 4. Create non-unique index on source for fast Admin Dashboard filtering
CREATE INDEX IF NOT EXISTS "bookings_source_idx"
  ON "bookings"("source");
