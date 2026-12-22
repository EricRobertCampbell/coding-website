import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("public"),
  displayName: text("display_name").notNull(),
  isMinor: boolean("is_minor").notNull().default(false),
  comparisonMode: text("comparison_mode").notNull().default("none"),
  newCap: integer("new_cap").notNull().default(20),
  olderCap: integer("older_cap").notNull().default(400),
  lastGrantDay: text("last_grant_day"),
  newGranted: integer("new_granted").notNull().default(0),
});

export const stack = pgTable("stack", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  visibility: text("visibility").notNull().default("private"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const stackClip = pgTable(
  "stack_clip",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.stackId] })],
);

export const cardSet = pgTable("card_set", {
  id: text("id").primaryKey(),
  stackId: text("stack_id")
    .notNull()
    .references(() => stack.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
});

export const card = pgTable("card", {
  id: text("id").primaryKey(),
  stackId: text("stack_id")
    .notNull()
    .references(() => stack.id, { onDelete: "cascade" }),
  cardSetId: text("card_set_id").references(() => cardSet.id, {
    onDelete: "set null",
  }),
  frontText: text("front_text").notNull().default(""),
  backText: text("back_text").notNull().default(""),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cardMedia = pgTable("card_media", {
  id: text("id").primaryKey(),
  cardId: text("card_id")
    .notNull()
    .references(() => card.id, { onDelete: "cascade" }),
  side: text("side").notNull(),
  kind: text("kind").notNull(),
  mime: text("mime").notNull(),
  path: text("path").notNull(),
});

export const review = pgTable("review", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  cardId: text("card_id")
    .notNull()
    .references(() => card.id, { onDelete: "cascade" }),
  result: boolean("result").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cardGrant = pgTable(
  "card_grant",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardId: text("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    grantedDay: text("granted_day").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.cardId] })],
);

export const studyDay = pgTable(
  "study_day",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    newStudied: integer("new_studied").notNull().default(0),
    olderStudied: integer("older_studied").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] })],
);

export const stackSetting = pgTable(
  "stack_setting",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
    newCap: integer("new_cap").notNull().default(20),
    olderCap: integer("older_cap").notNull().default(400),
  },
  (table) => [primaryKey({ columns: [table.userId, table.stackId] })],
);

export const studyDayStack = pgTable(
  "study_day_stack",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
    newCap: integer("new_cap"),
    olderCap: integer("older_cap"),
    newStudied: integer("new_studied").notNull().default(0),
    olderStudied: integer("older_studied").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day, table.stackId] })],
);

export const intention = pgTable(
  "intention",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.stackId] })],
);

export const classroom = pgTable("classroom", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
});

export const classMember = pgTable(
  "class_member",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classroom.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.classId, table.userId] })],
);

export const classStack = pgTable(
  "class_stack",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classroom.id, { onDelete: "cascade" }),
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.classId, table.stackId] })],
);

export const invite = pgTable("invite", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classroom.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const curriculum = pgTable("curriculum", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

export const outcome = pgTable("outcome", {
  id: text("id").primaryKey(),
  curriculumId: text("curriculum_id")
    .notNull()
    .references(() => curriculum.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  title: text("title").notNull(),
});

export const stackOutcome = pgTable(
  "stack_outcome",
  {
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
    outcomeId: text("outcome_id")
      .notNull()
      .references(() => outcome.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.stackId, table.outcomeId] })],
);

export const cardSetOutcome = pgTable(
  "card_set_outcome",
  {
    cardSetId: text("card_set_id")
      .notNull()
      .references(() => cardSet.id, { onDelete: "cascade" }),
    outcomeId: text("outcome_id")
      .notNull()
      .references(() => outcome.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.cardSetId, table.outcomeId] })],
);

export const cardOutcome = pgTable(
  "card_outcome",
  {
    cardId: text("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    outcomeId: text("outcome_id")
      .notNull()
      .references(() => outcome.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.cardId, table.outcomeId] })],
);

export const stackCurriculum = pgTable(
  "stack_curriculum",
  {
    stackId: text("stack_id")
      .notNull()
      .references(() => stack.id, { onDelete: "cascade" }),
    curriculumId: text("curriculum_id")
      .notNull()
      .references(() => curriculum.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.stackId, table.curriculumId] })],
);

export const cardSetCurriculum = pgTable(
  "card_set_curriculum",
  {
    cardSetId: text("card_set_id")
      .notNull()
      .references(() => cardSet.id, { onDelete: "cascade" }),
    curriculumId: text("curriculum_id")
      .notNull()
      .references(() => curriculum.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.cardSetId, table.curriculumId] })],
);

export const cardCurriculum = pgTable(
  "card_curriculum",
  {
    cardId: text("card_id")
      .notNull()
      .references(() => card.id, { onDelete: "cascade" }),
    curriculumId: text("curriculum_id")
      .notNull()
      .references(() => curriculum.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.cardId, table.curriculumId] })],
);

export const stage = pgTable("stage", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  enabled: boolean("enabled").notNull().default(true),
});

export const profileStage = pgTable(
  "profile_stage",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stageKey: text("stage_key")
      .notNull()
      .references(() => stage.key, { onDelete: "cascade" }),
    enabled: boolean("enabled").notNull().default(true),
  },
  (table) => [primaryKey({ columns: [table.userId, table.stageKey] })],
);

export const payment = pgTable("payment", {
  id: text("id").primaryKey(),
  payerUserId: text("payer_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  payerType: text("payer_type").notNull(),
  kind: text("kind").notNull(),
  classId: text("class_id"),
  amountCad: real("amount_cad").notNull(),
  gstCad: real("gst_cad").notNull(),
  status: text("status").notNull().default("pending"),
  checkoutToken: text("checkout_token"),
  secretToken: text("secret_token"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentCoverage = pgTable(
  "payment_coverage",
  {
    paymentId: text("payment_id")
      .notNull()
      .references(() => payment.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.paymentId, table.userId] })],
);

export const schema = {
  user,
  session,
  account,
  verification,
  profile,
  stack,
  stackClip,
  cardSet,
  card,
  cardMedia,
  review,
  cardGrant,
  studyDay,
  stackSetting,
  studyDayStack,
  intention,
  classroom,
  classMember,
  classStack,
  invite,
  curriculum,
  outcome,
  stackOutcome,
  cardSetOutcome,
  cardOutcome,
  stackCurriculum,
  cardSetCurriculum,
  cardCurriculum,
  stage,
  profileStage,
  payment,
  paymentCoverage,
};
