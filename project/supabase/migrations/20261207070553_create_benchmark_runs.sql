/*
# Create benchmark_runs table (single-tenant, no auth)

1. New Tables
- `benchmark_runs`: one row per red team benchmark execution against the guard engine.
  - `id` (uuid, primary key, auto-generated)
  - `label` (text) - user-provided name for the run
  - `sensitivity` (text) - guard sensitivity preset used: low | medium | high
  - `total_cases`, `attack_cases`, `benign_cases` (int) - corpus composition
  - `detected`, `missed`, `false_positives` (int) - outcome counts
  - `recall`, `precision_score`, `f1_score`, `false_positive_rate` (numeric 0-1) - headline metrics
  - `per_category` (jsonb) - metric breakdown per attack category
  - `case_results` (jsonb) - per-case detail (expected vs actual verdict)
  - `duration_ms` (int) - wall-clock time of the run
  - `created_at` (timestamptz)
2. Security
- Enable RLS on `benchmark_runs`.
- Grant SELECT + INSERT + DELETE to `anon` + `authenticated`: the app has no sign-in,
  so the anon-key client must be able to save and read shared benchmark history.
- Policies allow full CRUD to anon + authenticated because this data is intentionally
  shared/public for this single-tenant tool.
*/

CREATE TABLE IF NOT EXISTS benchmark_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  sensitivity text NOT NULL,
  total_cases int NOT NULL,
  attack_cases int NOT NULL,
  benign_cases int NOT NULL,
  detected int NOT NULL,
  missed int NOT NULL,
  false_positives int NOT NULL,
  recall numeric NOT NULL,
  precision_score numeric NOT NULL,
  f1_score numeric NOT NULL,
  false_positive_rate numeric NOT NULL,
  per_category jsonb NOT NULL,
  case_results jsonb NOT NULL,
  duration_ms int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE benchmark_runs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON benchmark_runs TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can read benchmark runs" ON benchmark_runs;
CREATE POLICY "Anyone can read benchmark runs" ON benchmark_runs
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can save benchmark runs" ON benchmark_runs;
CREATE POLICY "Anyone can save benchmark runs" ON benchmark_runs
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete benchmark runs" ON benchmark_runs;
CREATE POLICY "Anyone can delete benchmark runs" ON benchmark_runs
FOR DELETE TO anon, authenticated USING (true);
