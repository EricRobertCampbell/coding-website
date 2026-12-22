export const bootstrapSql = `
CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "session" (
  id text PRIMARY KEY,
  expires_at timestamp NOT NULL,
  token text NOT NULL UNIQUE,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  ip_address text,
  user_agent text,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "account" (
  id text PRIMARY KEY,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamp,
  refresh_token_expires_at timestamp,
  scope text,
  password text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "verification" (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamp NOT NULL,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);
CREATE TABLE IF NOT EXISTS profile (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'public',
  display_name text NOT NULL,
  is_minor boolean NOT NULL DEFAULT false,
  comparison_mode text NOT NULL DEFAULT 'none',
  new_cap integer NOT NULL DEFAULT 20,
  older_cap integer NOT NULL DEFAULT 400,
  last_grant_day text,
  new_granted integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS stack (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title text NOT NULL,
  visibility text NOT NULL DEFAULT 'private',
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS card_set (
  id text PRIMARY KEY,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  title text NOT NULL
);
CREATE TABLE IF NOT EXISTS card (
  id text PRIMARY KEY,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  card_set_id text REFERENCES card_set(id) ON DELETE SET NULL,
  front_text text NOT NULL DEFAULT '',
  back_text text NOT NULL DEFAULT '',
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS card_media (
  id text PRIMARY KEY,
  card_id text NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  side text NOT NULL,
  kind text NOT NULL,
  mime text NOT NULL,
  path text NOT NULL
);
CREATE TABLE IF NOT EXISTS review (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  card_id text NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  result boolean NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS card_grant (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  card_id text NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  granted_day text NOT NULL,
  PRIMARY KEY (user_id, card_id)
);
CREATE TABLE IF NOT EXISTS study_day (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  day text NOT NULL,
  new_studied integer NOT NULL DEFAULT 0,
  older_studied integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
CREATE TABLE IF NOT EXISTS stack_setting (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  new_cap integer NOT NULL DEFAULT 20,
  older_cap integer NOT NULL DEFAULT 400,
  PRIMARY KEY (user_id, stack_id)
);
CREATE TABLE IF NOT EXISTS study_day_stack (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  day text NOT NULL,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  new_cap integer,
  older_cap integer,
  new_studied integer NOT NULL DEFAULT 0,
  older_studied integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, stack_id)
);
CREATE TABLE IF NOT EXISTS intention (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, stack_id)
);
CREATE TABLE IF NOT EXISTS classroom (
  id text PRIMARY KEY,
  teacher_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL
);
CREATE TABLE IF NOT EXISTS class_member (
  class_id text NOT NULL REFERENCES classroom(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, user_id)
);
CREATE TABLE IF NOT EXISTS class_stack (
  class_id text NOT NULL REFERENCES classroom(id) ON DELETE CASCADE,
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, stack_id)
);
CREATE TABLE IF NOT EXISTS invite (
  id text PRIMARY KEY,
  class_id text NOT NULL REFERENCES classroom(id) ON DELETE CASCADE,
  email text NOT NULL,
  token text NOT NULL UNIQUE,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS curriculum (
  id text PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE IF NOT EXISTS outcome (
  id text PRIMARY KEY,
  curriculum_id text NOT NULL REFERENCES curriculum(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL
);
CREATE TABLE IF NOT EXISTS stack_outcome (
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  outcome_id text NOT NULL REFERENCES outcome(id) ON DELETE CASCADE,
  PRIMARY KEY (stack_id, outcome_id)
);
CREATE TABLE IF NOT EXISTS card_set_outcome (
  card_set_id text NOT NULL REFERENCES card_set(id) ON DELETE CASCADE,
  outcome_id text NOT NULL REFERENCES outcome(id) ON DELETE CASCADE,
  PRIMARY KEY (card_set_id, outcome_id)
);
CREATE TABLE IF NOT EXISTS card_outcome (
  card_id text NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  outcome_id text NOT NULL REFERENCES outcome(id) ON DELETE CASCADE,
  PRIMARY KEY (card_id, outcome_id)
);
CREATE TABLE IF NOT EXISTS stack_curriculum (
  stack_id text NOT NULL REFERENCES stack(id) ON DELETE CASCADE,
  curriculum_id text NOT NULL REFERENCES curriculum(id) ON DELETE CASCADE,
  PRIMARY KEY (stack_id, curriculum_id)
);
CREATE TABLE IF NOT EXISTS card_set_curriculum (
  card_set_id text NOT NULL REFERENCES card_set(id) ON DELETE CASCADE,
  curriculum_id text NOT NULL REFERENCES curriculum(id) ON DELETE CASCADE,
  PRIMARY KEY (card_set_id, curriculum_id)
);
CREATE TABLE IF NOT EXISTS card_curriculum (
  card_id text NOT NULL REFERENCES card(id) ON DELETE CASCADE,
  curriculum_id text NOT NULL REFERENCES curriculum(id) ON DELETE CASCADE,
  PRIMARY KEY (card_id, curriculum_id)
);
CREATE TABLE IF NOT EXISTS stage (
  key text PRIMARY KEY,
  label text NOT NULL,
  enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS profile_stage (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  stage_key text NOT NULL REFERENCES stage(key) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  PRIMARY KEY (user_id, stage_key)
);
CREATE TABLE IF NOT EXISTS payment (
  id text PRIMARY KEY,
  payer_user_id text REFERENCES "user"(id) ON DELETE SET NULL,
  payer_type text NOT NULL,
  kind text NOT NULL,
  class_id text,
  amount_cad real NOT NULL,
  gst_cad real NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  checkout_token text,
  secret_token text,
  created_at timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payment_coverage (
  payment_id text NOT NULL REFERENCES payment(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  PRIMARY KEY (payment_id, user_id)
);
INSERT INTO curriculum (id, name)
VALUES ('alberta-programming', 'Alberta programming curriculum')
ON CONFLICT (id) DO NOTHING;
INSERT INTO outcome (id, curriculum_id, code, title)
VALUES ('classification-3-1', 'alberta-programming', '3.1', 'Classification 3.1')
ON CONFLICT (id) DO NOTHING;
DELETE FROM outcome WHERE id IN ('math-30-1-01', 'math-30-1-02', 'math-30-1-03', 'math-30-1-04', 'math-30-1-05', 'math-30-1-06', 'math-30-1-07', 'math-30-1-08', 'math-30-1-09', 'math-30-1-10', 'math-30-1-11', 'math-30-1-12', 'math-30-1-13', 'math-30-1-14', 'math-30-1-15', 'math-30-1-16', 'math-30-1-17', 'math-30-1-18', 'math-30-1-19', 'math-30-1-20', 'math-30-1-21', 'math-30-1-22', 'math-30-1-23', 'math-30-1-24', 'math-30-2-01', 'math-30-2-02', 'math-30-2-03', 'math-30-2-04', 'math-30-2-05', 'math-30-2-06', 'math-30-2-07', 'math-30-2-08', 'math-30-2-09', 'math-30-2-10', 'math-30-2-11', 'math-30-2-12', 'math-30-2-13', 'math-30-2-14', 'math-30-2-15', 'math-30-2-16', 'math-30-2-17', 'math-30-3-01', 'math-30-3-02', 'math-30-3-03', 'math-30-3-04', 'math-30-3-05', 'math-30-3-06', 'math-30-3-07', 'math-30-3-08', 'math-30-3-09', 'math-30-3-10', 'math-30-3-11');
DELETE FROM curriculum WHERE id IN ('alberta-math-30-2', 'alberta-math-30-3');
INSERT INTO curriculum (id, name)
VALUES ('alberta-math-30-1', 'Alberta Mathematics 30-1')
ON CONFLICT (id) DO NOTHING;
INSERT INTO stage (key, label, enabled) VALUES
  ('comparison', 'Comparison', true),
  ('curriculum', 'Curriculum links', true),
  ('payments', 'Payments', true)
ON CONFLICT (key) DO NOTHING;
`;
