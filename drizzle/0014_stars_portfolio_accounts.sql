-- Stars rating (default 1), student portfolio media (gallery + practice video),
-- manual Entreprise-page activation (profile_visible kept, now admin-toggled only),
-- and staff accounts activation flag.
ALTER TABLE students ADD COLUMN IF NOT EXISTS star_rating INTEGER NOT NULL DEFAULT 1;
ALTER TABLE students ADD COLUMN IF NOT EXISTS gallery_images TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS practice_video_url TEXT;
DO $$ BEGIN
  ALTER TABLE students ADD CONSTRAINT students_star_rating_check CHECK (star_rating BETWEEN 1 AND 5);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
