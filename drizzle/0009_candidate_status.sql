-- Candidate status: new applicant vs returning student, with previous year and matricule
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "candidate_status" text NOT NULL DEFAULT 'nouveau';
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "previous_year" text;
ALTER TABLE "students" ADD COLUMN IF NOT EXISTS "previous_student_number" text;
