-- Postgres migration for Supabase Canada Central.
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
INSERT INTO curriculum (id, name) VALUES
  ('alberta-math-30-1', 'Alberta Mathematics 30-1'),
  ('alberta-math-30-2', 'Alberta Mathematics 30-2'),
  ('alberta-math-30-3', 'Alberta Mathematics 30-3')
ON CONFLICT (id) DO NOTHING;
INSERT INTO outcome (id, curriculum_id, code, title) VALUES
  ('math-30-1-01', 'alberta-math-30-1', 'T.1', 'Demonstrate an understanding of angles in standard position, expressed in degrees and radians.'),
  ('math-30-1-02', 'alberta-math-30-1', 'T.2', 'Develop and apply the equation of the unit circle.'),
  ('math-30-1-03', 'alberta-math-30-1', 'T.3', 'Solve problems, using the six trigonometric ratios for angles expressed in radians and degrees.'),
  ('math-30-1-04', 'alberta-math-30-1', 'T.4', 'Graph and analyze the trigonometric functions sine, cosine and tangent to solve problems.'),
  ('math-30-1-05', 'alberta-math-30-1', 'T.5', 'Solve, algebraically and graphically, first and second degree trigonometric equations with the domain expressed in degrees and radians.'),
  ('math-30-1-06', 'alberta-math-30-1', 'T.6', 'Prove trigonometric identities, using reciprocal, quotient, Pythagorean, sum or difference, and double-angle identities.'),
  ('math-30-1-07', 'alberta-math-30-1', 'RF.1', 'Demonstrate an understanding of operations on, and compositions of, functions.'),
  ('math-30-1-08', 'alberta-math-30-1', 'RF.2', 'Demonstrate an understanding of the effects of horizontal and vertical translations on the graphs of functions and their related equations.'),
  ('math-30-1-09', 'alberta-math-30-1', 'RF.3', 'Demonstrate an understanding of the effects of horizontal and vertical stretches on the graphs of functions and their related equations.'),
  ('math-30-1-10', 'alberta-math-30-1', 'RF.4', 'Apply translations and stretches to the graphs and equations of functions.'),
  ('math-30-1-11', 'alberta-math-30-1', 'RF.5', 'Demonstrate an understanding of the effects of reflections on the graphs of functions and their related equations, including reflections through the x-axis, the y-axis, and the line y = x.'),
  ('math-30-1-12', 'alberta-math-30-1', 'RF.6', 'Demonstrate an understanding of inverses of relations.'),
  ('math-30-1-13', 'alberta-math-30-1', 'RF.7', 'Demonstrate an understanding of logarithms.'),
  ('math-30-1-14', 'alberta-math-30-1', 'RF.8', 'Demonstrate an understanding of the product, quotient and power laws of logarithms.'),
  ('math-30-1-15', 'alberta-math-30-1', 'RF.9', 'Graph and analyze exponential and logarithmic functions.'),
  ('math-30-1-16', 'alberta-math-30-1', 'RF.10', 'Solve problems that involve exponential and logarithmic equations.'),
  ('math-30-1-17', 'alberta-math-30-1', 'RF.11', 'Demonstrate an understanding of factoring polynomials of degree greater than 2, limited to polynomials of degree 5 or less with integral coefficients.'),
  ('math-30-1-18', 'alberta-math-30-1', 'RF.12', 'Graph and analyze polynomial functions, limited to polynomial functions of degree 5 or less.'),
  ('math-30-1-19', 'alberta-math-30-1', 'RF.13', 'Graph and analyze radical functions, limited to functions involving one radical.'),
  ('math-30-1-20', 'alberta-math-30-1', 'RF.14', 'Graph and analyze rational functions, limited to numerators and denominators that are monomials, binomials or trinomials.'),
  ('math-30-1-21', 'alberta-math-30-1', 'PC.1', 'Apply the fundamental counting principle to solve problems.'),
  ('math-30-1-22', 'alberta-math-30-1', 'PC.2', 'Determine the number of permutations of n elements taken r at a time to solve problems.'),
  ('math-30-1-23', 'alberta-math-30-1', 'PC.3', 'Determine the number of combinations of n different elements taken r at a time to solve problems.'),
  ('math-30-1-24', 'alberta-math-30-1', 'PC.4', 'Expand powers of a binomial in a variety of ways, including using the binomial theorem, restricted to exponents that are natural numbers.'),
  ('math-30-2-01', 'alberta-math-30-2', 'LR.1', 'Analyze puzzles and games that involve numerical and logical reasoning, using problem-solving strategies.'),
  ('math-30-2-02', 'alberta-math-30-2', 'LR.2', 'Solve problems that involve the application of set theory.'),
  ('math-30-2-03', 'alberta-math-30-2', 'P.1', 'Interpret and assess the validity of odds and probability statements.'),
  ('math-30-2-04', 'alberta-math-30-2', 'P.2', 'Solve problems that involve the probability of mutually exclusive and non-mutually exclusive events.'),
  ('math-30-2-05', 'alberta-math-30-2', 'P.3', 'Solve problems that involve the probability of two events.'),
  ('math-30-2-06', 'alberta-math-30-2', 'P.4', 'Solve problems that involve the fundamental counting principle.'),
  ('math-30-2-07', 'alberta-math-30-2', 'P.5', 'Solve problems that involve permutations.'),
  ('math-30-2-08', 'alberta-math-30-2', 'P.6', 'Solve problems that involve combinations.'),
  ('math-30-2-09', 'alberta-math-30-2', 'RF.1', 'Determine equivalent forms of rational expressions, limited to numerators and denominators that are monomials and binomials.'),
  ('math-30-2-10', 'alberta-math-30-2', 'RF.2', 'Perform operations on rational expressions, limited to numerators and denominators that are monomials and binomials.'),
  ('math-30-2-11', 'alberta-math-30-2', 'RF.3', 'Solve problems that involve rational equations, limited to numerators and denominators that are monomials and binomials.'),
  ('math-30-2-12', 'alberta-math-30-2', 'RF.4', 'Demonstrate an understanding of logarithms and the laws of logarithms.'),
  ('math-30-2-13', 'alberta-math-30-2', 'RF.5', 'Solve problems that involve exponential equations.'),
  ('math-30-2-14', 'alberta-math-30-2', 'RF.6', 'Represent data, using exponential and logarithmic functions, to solve problems.'),
  ('math-30-2-15', 'alberta-math-30-2', 'RF.7', 'Represent data, using polynomial functions of degree 3 or less, to solve problems.'),
  ('math-30-2-16', 'alberta-math-30-2', 'RF.8', 'Represent data, using sinusoidal functions, to solve problems.'),
  ('math-30-2-17', 'alberta-math-30-2', 'MRP.1', 'Research and give a presentation on a current event or an area of interest that involves mathematics.'),
  ('math-30-3-01', 'alberta-math-30-3', 'M.1', 'Demonstrate an understanding of the limitations of measuring instruments, including precision, accuracy, uncertainty and tolerance, and solve problems.'),
  ('math-30-3-02', 'alberta-math-30-3', 'G.1', 'Solve problems by using the sine law and cosine law, excluding the ambiguous case.'),
  ('math-30-3-03', 'alberta-math-30-3', 'G.2', 'Solve problems that involve triangles, quadrilaterals and regular polygons.'),
  ('math-30-3-04', 'alberta-math-30-3', 'G.3', 'Demonstrate an understanding of transformations on a 2-D shape or a 3-D object, including translations, rotations, reflections and dilations.'),
  ('math-30-3-05', 'alberta-math-30-3', 'N.1', 'Analyze puzzles and games that involve logical reasoning, using problem-solving strategies.'),
  ('math-30-3-06', 'alberta-math-30-3', 'N.2', 'Solve problems that involve the acquisition of a vehicle by buying, leasing, or leasing to buy.'),
  ('math-30-3-07', 'alberta-math-30-3', 'N.3', 'Critique the viability of small business options by considering expenses, sales, and profit or loss.'),
  ('math-30-3-08', 'alberta-math-30-3', 'A.1', 'Demonstrate an understanding of linear relations by recognizing patterns and trends, graphing, creating tables of values, writing equations, interpolating and extrapolating, and solving problems.'),
  ('math-30-3-09', 'alberta-math-30-3', 'S.1', 'Solve problems that involve measures of central tendency, including mean, median, mode, weighted mean and trimmed mean.'),
  ('math-30-3-10', 'alberta-math-30-3', 'S.2', 'Analyze and describe percentiles.'),
  ('math-30-3-11', 'alberta-math-30-3', 'P.1', 'Analyze and interpret problems that involve probability.')
ON CONFLICT (id) DO NOTHING;
INSERT INTO stage (key, label, enabled) VALUES
  ('comparison', 'Comparison', true),
  ('curriculum', 'Curriculum links', true),
  ('payments', 'Payments', true)
ON CONFLICT (key) DO NOTHING;
