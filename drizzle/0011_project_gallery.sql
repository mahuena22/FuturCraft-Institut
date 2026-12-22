-- Allow multiple portfolio media images per student project (Upwork-style gallery)
ALTER TABLE student_projects
ADD COLUMN IF NOT EXISTS gallery_images text NOT NULL DEFAULT '[]';
