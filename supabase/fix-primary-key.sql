-- Fix: judge_name must NOT be the primary key (one judge has many topics).
-- Run in Supabase SQL Editor after backing up if you already have scored data.

-- Option A: Table is empty or you can re-import CSV — simplest
DROP TABLE IF EXISTS "KES-Judge";

CREATE TABLE "KES-Judge" (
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

CREATE INDEX idx_kes_judge_name ON "KES-Judge" (judge_name);
CREATE INDEX idx_kes_judge_email ON "KES-Judge" (judge_email);

ALTER TABLE "KES-Judge" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_select_kes_judge"
  ON "KES-Judge" FOR SELECT TO anon USING (true);

CREATE POLICY "anon_update_kes_judge"
  ON "KES-Judge" FOR UPDATE TO anon USING (true) WITH CHECK (true);

-- Then: Table Editor → Import CSV again (87 rows expected)
