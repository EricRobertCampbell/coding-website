import { Form } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, profile } from "~/db/schema";
import { rankLearners } from "~/lib/comparison";
import { requireUser } from "~/lib/session.server";
import { stageEnabledFor } from "~/lib/stages.server";
import { latentStats } from "~/lib/study.server";
import type { Route } from "./+types/compare";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (!(await stageEnabledFor(user.id, "comparison"))) {
    return { user, rows: [], mode: "none", stageOff: true };
  }
  const db = await getDb();
  const mode = user.profile.comparisonMode;
  if (mode === "none") {
    return { user, rows: [], mode };
  }
  let userIds = [user.id];
  if (mode === "global") {
    const profiles = await db.select().from(profile);
    userIds = profiles.map((row) => row.userId);
  } else {
    const memberships = await db
      .select()
      .from(classMember)
      .where(eq(classMember.userId, user.id));
    const ids = new Set<string>([user.id]);
    for (const membership of memberships) {
      const members = await db
        .select()
        .from(classMember)
        .where(eq(classMember.classId, membership.classId));
      for (const member of members) ids.add(member.userId);
    }
    userIds = [...ids];
  }
  const learners = [];
  for (const userId of userIds) {
    const [row] = await db
      .select()
      .from(profile)
      .where(eq(profile.userId, userId))
      .limit(1);
    if (!row) continue;
    const stats = await latentStats(userId);
    learners.push({
      userId,
      displayName: row.displayName,
      isMinor: row.isMinor,
      latentScores: stats.map((stat) => stat.latent),
    });
  }
  return {
    user,
    mode,
    rows: rankLearners(learners, mode === "global" ? "public" : "class"),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const mode = String(form.get("mode") ?? "none");
  const db = await getDb();
  await db
    .update(profile)
    .set({
      comparisonMode: mode === "class" || mode === "global" ? mode : "none",
    })
    .where(eq(profile.userId, user.id));
  return null;
}

export default function Compare({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Your progress" user={loaderData.user}>
      <Panel>
        <Form method="post" className="mb-6">
          <Field label="Show">
            <select
              className={inputClass}
              name="mode"
              defaultValue={loaderData.mode}
            >
              <option value="none">No one</option>
              <option value="class">The class</option>
              <option value="global">Everyone</option>
            </select>
          </Field>
          <button className={buttonClass} type="submit">
            Save
          </button>
        </Form>
        {"stageOff" in loaderData && loaderData.stageOff ? (
          <p>
            This list is turned off. Turn the stage back on, then return to
            this page.
          </p>
        ) : loaderData.mode === "none" ? (
          <p>The list is off. Choose class or everyone to see names and ranks.</p>
        ) : (
          <ol>
            {loaderData.rows.map((row) => (
              <li key={row.userId}>
                {row.rank}. {row.name} — {(row.score * 100).toFixed(0)}%
                {row.userId === loaderData.user.id ? " (You!)" : ""}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </Shell>
  );
}
