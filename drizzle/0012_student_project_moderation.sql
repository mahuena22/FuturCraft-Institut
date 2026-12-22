-- Student-submitted projects require admin approval before appearing publicly
ALTER TABLE student_projects
ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'publie',
ADD COLUMN IF NOT EXISTS admin_note text;

CREATE INDEX IF NOT EXISTS student_projects_status_idx ON student_projects (status);
