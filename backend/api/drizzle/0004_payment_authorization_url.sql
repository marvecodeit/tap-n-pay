ALTER TABLE "payment_transaction"
  ADD COLUMN IF NOT EXISTS "authorization_url" text;
