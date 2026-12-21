import { redirect } from "react-router";
import { eq } from "drizzle-orm";
import { getDb } from "~/db/client";
import { profile } from "~/db/schema";
import type { Role } from "./access";
import { getAuth, ensureProfile } from "./auth.server";

export async function getSessionUser(request: Request) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return null;
  }
  const current = await ensureProfile(
    session.user.id,
    session.user.name,
    session.user.email,
  );
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role: current.role as Role,
    profile: current,
  };
}

export async function requireUser(request: Request) {
  const user = await getSessionUser(request);
  if (!user) {
    throw redirect("/login");
  }
  return user;
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);
  if (user.role !== "admin") {
    throw redirect("/home");
  }
  return user;
}

export async function updateProfileRole(userId: string, role: Role) {
  const db = await getDb();
  await db.update(profile).set({ role }).where(eq(profile.userId, userId));
}
