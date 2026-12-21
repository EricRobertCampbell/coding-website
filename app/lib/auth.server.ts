import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { getDb } from "~/db/client";
import { profile, schema, user } from "~/db/schema";

const globalStore = globalThis as typeof globalThis & {
  __knowledgeAuth?: Awaited<ReturnType<typeof createAuth>>;
};

export async function getAuth() {
  if (!globalStore.__knowledgeAuth) {
    globalStore.__knowledgeAuth = await createAuth();
  }
  return globalStore.__knowledgeAuth;
}

async function createAuth() {
  const db = await getDb();
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
    },
    secret: authSecret(),
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:5173",
    databaseHooks: {
      user: {
        create: {
          after: async (created) => {
            await ensureProfile(created.id, created.name, created.email);
          },
        },
      },
    },
  });
}

function authSecret() {
  if (process.env.BETTER_AUTH_SECRET) {
    return process.env.BETTER_AUTH_SECRET;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BETTER_AUTH_SECRET is missing. Please set it in the environment, then restart the server.",
    );
  }
  return "dev-only-change-me-knowledge-cards";
}

export async function ensureProfile(
  userId: string,
  displayName: string,
  email: string,
) {
  const db = await getDb();
  const existing = await db
    .select()
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  if (existing[0]) {
    return existing[0];
  }

  const users = await db.select({ id: user.id }).from(user);
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const role =
    (adminEmail && email.toLowerCase() === adminEmail) || users.length <= 1
      ? "admin"
      : "public";

  const created = {
    userId,
    role,
    displayName,
    isMinor: false,
    comparisonMode: "none",
    newCap: 20,
    olderCap: 400,
    lastGrantDay: null,
    newGranted: 0,
  };
  await db.insert(profile).values(created);
  return created;
}
