-- Scholarship (bourse) workflow + duration-based registration fees
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "is_scholarship_candidate" boolean NOT NULL DEFAULT false;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_status" text NOT NULL DEFAULT 'none';
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_type" text;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_provider" text;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_percent" integer;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_justification_url" text;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_declared_at" timestamp;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_validated_by" text;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_validated_at" timestamp;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_admin_note" text;

ALTER TABLE "formations" ADD COLUMN IF NOT EXISTS "duration_months" integer;

-- Duration-based registration fees: 10 000 FCFA for <= 3 months, 40 000 FCFA otherwise
UPDATE "formations" SET "duration_months" = CASE
  WHEN lower("duration") ~ '(^|\D)(\d+)\s*an' THEN (substring("duration" from '(\d+)\s*an'))::int * 12
  WHEN lower("duration") ~ '\d+\s*mois' THEN (substring("duration" from '(\d+)\s*mois'))::int
  ELSE NULL
END;

UPDATE "formations" SET "registration_fee" = CASE
  WHEN "duration_months" IS NOT NULL AND "duration_months" <= 3 THEN 10000
  ELSE 40000
END;
