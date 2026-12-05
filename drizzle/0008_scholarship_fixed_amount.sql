-- Scholarship (Bourse Pour Elles): fixed payable amount of 100 000 FCFA regardless of formation
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "scholarship_payable_amount" integer;
