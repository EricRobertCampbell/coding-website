import { Form } from "react-router";
import { eq, inArray } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, profile, user as userTable } from "~/db/schema";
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
  const profiles =
    userIds.length === 0
      ? []
      : await db.select().from(profile).where(inArray(profile.userId, userIds));
  const accounts =
    userIds.length === 0
      ? []
      : await db
          .select({ id: userTable.id, email: userTable.email })
          .from(userTable)
          .where(inArray(userTable.id, userIds));
  const emailById = new Map(accounts.map((account) => [account.id, account.email]));
  const learners = [];
  for (const row of profiles) {
    const email = emailById.get(row.userId);
    if (!email) continue;
    const stats = await latentStats(row.userId);
    learners.push({
      userId: row.userId,
      displayName: row.displayName,
      email,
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
        <p className="mb-4">
          The list comes first. Each row shows a rank, an email address, and the
          learner’s mean estimated chance of success. A minor in the public list
          appears only as anonymized initials, never as an email.
        </p>
        {"stageOff" in loaderData && loaderData.stageOff ? (
          <p className="mb-4">
            This list is turned off. Please turn the stage back on, then return
            to this page.
          </p>
        ) : loaderData.mode === "none" ? (
          <p className="mb-4">
            The list is off. Choose the class or everyone to see the email
            list and the ranks.
          </p>
        ) : (
          <ol className="mb-6">
            {loaderData.rows.map((row) => (
              <li key={row.userId} className="mb-3 text-lg">
                <span className="mr-2 font-bold text-slate-500">{row.rank}.</span>
                <span className="rounded-full bg-fuchsia-200 px-3 py-1 text-2xl font-black tracking-tight text-fuchsia-900">
                  {row.name}
                </span>
                <span className="ml-2 font-semibold">
                  {(row.score * 100).toFixed(0)}%
                  {row.userId === loaderData.user.id ? " (You!)" : ""}
                </span>
              </li>
            ))}
          </ol>
        )}
        <Form method="post">
          <Field
            label="Show"
            hint="Choose the class, everyone, or no one. Saving changes the list above."
          >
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
      </Panel>
    </Shell>
  );
}
