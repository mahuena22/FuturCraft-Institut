-- Student profile/payment change requests: every change made by a student
-- after registration must be approved by the administration.
CREATE TABLE IF NOT EXISTS student_change_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  payload TEXT NOT NULL,
  payment_note TEXT,
  status TEXT NOT NULL DEFAULT 'en_attente',
  admin_note TEXT,
  reviewed_by TEXT,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  reviewed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS student_change_requests_student_idx ON student_change_requests (student_id);
CREATE INDEX IF NOT EXISTS student_change_requests_status_idx ON student_change_requests (status);
