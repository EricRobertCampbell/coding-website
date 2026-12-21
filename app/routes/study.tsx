import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import {
  Field,
  Panel,
  Shell,
  buttonClass,
  inputClass,
  stackCardClass,
} from "~/components/shell";
import { getDb } from "~/db/client";
import { intention, profile, studyDayStack } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import { applyDailyGrant, latentStats, studyableStacks } from "~/lib/study.server";
import { edmontonDayKey } from "~/lib/study-day";
import type { Route } from "./+types/study";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  await applyDailyGrant(user.id);
  const stacks = await studyableStacks(user.id);
  const stats = await latentStats(user.id);
  const latentById = new Map(stats.map((stat) => [stat.stackId, stat.latent]));
  const db = await getDb();
  const chosen = await db
    .select()
    .from(intention)
    .where(eq(intention.userId, user.id));
  return {
    user,
    stacks: leastLikelyFirst(
      stacks.map((stack) => ({
        ...stack,
        latent: latentById.get(stack.id) ?? 0.5,
      })),
    ),
    chosen: chosen.map((row) => row.stackId),
    profile: user.profile,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const db = await getDb();
  const newCap = Number(form.get("newCap") ?? 20);
  const olderCap = Number(form.get("olderCap") ?? 400);
  await db
    .update(profile)
    .set({
      newCap: Number.isFinite(newCap) ? Math.max(0, newCap) : 20,
      olderCap: Number.isFinite(olderCap) ? Math.max(0, olderCap) : 400,
    })
    .where(eq(profile.userId, user.id));

  await db.delete(intention).where(eq(intention.userId, user.id));
  const stackIds = form.getAll("stackId").map(String);
  for (const stackId of stackIds) {
    await db.insert(intention).values({ userId: user.id, stackId });
    const stackNew = form.get(`newCap-${stackId}`);
    const stackOlder = form.get(`olderCap-${stackId}`);
    const today = edmontonDayKey(new Date());
    await db
      .insert(studyDayStack)
      .values({
        userId: user.id,
        day: today,
        stackId,
        newCap: stackNew === null || stackNew === "" ? null : Number(stackNew),
        olderCap:
          stackOlder === null || stackOlder === "" ? null : Number(stackOlder),
        newStudied: 0,
        olderStudied: 0,
      })
      .onConflictDoUpdate({
        target: [studyDayStack.userId, studyDayStack.day, studyDayStack.stackId],
        set: {
          newCap: stackNew === null || stackNew === "" ? null : Number(stackNew),
          olderCap:
            stackOlder === null || stackOlder === "" ? null : Number(stackOlder),
        },
      });
  }
  throw redirect("/review");
}

export default function Study({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="What do you want to study?" user={loaderData.user}>
      <Panel>
        {loaderData.stacks.length === 0 ? (
          <p>
            You have no stacks to study. <Link to="/stacks/new">Create one</Link> or
            open a public stack first.
          </p>
        ) : (
          <Form method="post">
            <fieldset className="mb-6">
              <legend className="mb-2 font-bold">Study with the most intention</legend>
              <div className="grid gap-3 sm:grid-cols-2">
              {loaderData.stacks.map((stack) => (
                <div key={stack.id} className={stackCardClass}>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      name="stackId"
                      value={stack.id}
                      defaultChecked={loaderData.chosen.includes(stack.id)}
                    />
                    {stack.title}
                  </label>
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    <Field label={`New-card cap for ${stack.title}`}>
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        name={`newCap-${stack.id}`}
                        placeholder="Use daily cap"
                      />
                    </Field>
                    <Field label={`Older-card cap for ${stack.title}`}>
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        name={`olderCap-${stack.id}`}
                        placeholder="Use daily cap"
                      />
                    </Field>
                  </div>
                </div>
              ))}
              </div>
            </fieldset>
            <Field label="New cards per day">
              <input
                className={inputClass}
                type="number"
                min={0}
                name="newCap"
                defaultValue={loaderData.profile.newCap}
              />
            </Field>
            <Field label="Older cards per day">
              <input
                className={inputClass}
                type="number"
                min={0}
                name="olderCap"
                defaultValue={loaderData.profile.olderCap}
              />
            </Field>
            <button className={buttonClass} type="submit">
              Start studying
            </button>
          </Form>
        )}
      </Panel>
    </Shell>
  );
}
