-- JHC-KES: Run in Supabase Dashboard → SQL Editor
-- Creates the table and policies expected by src/services/supabaseService.ts

CREATE TABLE IF NOT EXISTS "KES-Judge" (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  judge_name text NOT NULL,
  judge_name_kor text,
  judge_email text,
  topic_code text NOT NULL,
  abstract_title text,
  presenting_author text,
  department text,
  organization text,
  presentation_time text,
  originality text,
  methodology text,
  conclusions text,
  academic_contribution text,
  total_score text,
  rank integer
);

-- Optional: speed up login and topic lookups
CREATE INDEX IF NOT EXISTS idx_kes_judge_name ON "KES-Judge" (judge_name);
CREATE INDEX IF NOT EXISTS idx_kes_judge_email ON "KES-Judge" (judge_email);

ALTER TABLE "KES-Judge" ENABLE ROW LEVEL SECURITY;

-- App uses anon key only (no Supabase Auth). Adjust if you add stricter rules later.
CREATE POLICY "anon_select_kes_judge"
  ON "KES-Judge" FOR SELECT TO anon USING (true);

CREATE POLICY "anon_update_kes_judge"
  ON "KES-Judge" FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Example row (delete after testing)
-- INSERT INTO "KES-Judge" (
--   judge_name, judge_name_kor, judge_email,
--   topic_code, abstract_title, presenting_author, department, organization
-- ) VALUES (
--   'Test Judge', '테스트', 'test@example.com',
--   'P-1', 'Sample abstract title', 'Author Name', 'Neurology', 'SNU Hospital'
-- );
