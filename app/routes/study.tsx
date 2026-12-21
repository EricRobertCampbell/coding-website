import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, checkboxClass, inputClass, stackCardInteractiveClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { intention, profile, studyDayStack } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import {
  applyDailyGrant,
  latentStats,
  setStudyIntention,
  studyableStacks,
} from "~/lib/study.server";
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

  const stackIds = form.getAll("stackId").map(String);
  await setStudyIntention(user.id, stackIds);
  for (const stackId of stackIds) {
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
    <Shell title="What would you most like to study today?" user={loaderData.user}>
      <Panel>
        {loaderData.stacks.length === 0 ? (
          <p>
            You have no stacks to study yet. <Link to="/stacks/new">Create a stack</Link>,
            or open a public stack, then return here to begin.
          </p>
        ) : (
          <Form method="post">
            <p className="mb-4">
              Set the daily limits first. Each logged-in day is worth 20 new
              cards, and older cards enter review only when the scheduler selects
              them. After those limits, choose the stacks you wish to study with
              the most intention. A number beside a stack overrides the daily
              limit for that stack alone.
            </p>
            <Field
              label="New cards per day"
              hint="These are cards you have not yet reviewed. Unused new cards do not carry forward to the next day."
            >
              <input
                className={inputClass}
                type="number"
                min={0}
                name="newCap"
                defaultValue={loaderData.profile.newCap}
              />
            </Field>
            <Field
              label="Older cards per day"
              hint="These are cards you have already seen. The usual limit is 400, and you may lower it if you wish."
            >
              <input
                className={inputClass}
                type="number"
                min={0}
                name="olderCap"
                defaultValue={loaderData.profile.olderCap}
              />
            </Field>
            <fieldset className="mb-6">
              <legend className="mb-2 font-bold">Study with the most intention</legend>
              <p className="mb-3">
                Check each stack that deserves your closest attention today. You
                may also set a tighter new-card or older-card limit for that
                stack. Leave a limit blank to use the daily figure above.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
              {loaderData.stacks.map((stack) => (
                <div key={stack.id} className={stackCardInteractiveClass}>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      className={checkboxClass}
                      type="checkbox"
                      name="stackId"
                      value={stack.id}
                      defaultChecked={loaderData.chosen.includes(stack.id)}
                    />
                    {stack.title}
                  </label>
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    <Field
                      label={`New-card limit for ${stack.title}`}
                      hint="Leave this blank to follow the daily new-card limit."
                    >
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        name={`newCap-${stack.id}`}
                        placeholder="Use the daily limit"
                      />
                    </Field>
                    <Field
                      label={`Older-card limit for ${stack.title}`}
                      hint="Leave this blank to follow the daily older-card limit."
                    >
                      <input
                        className={inputClass}
                        type="number"
                        min={0}
                        name={`olderCap-${stack.id}`}
                        placeholder="Use the daily limit"
                      />
                    </Field>
                  </div>
                </div>
              ))}
              </div>
            </fieldset>
            <button className={buttonClass} type="submit">
              Begin the review
            </button>
          </Form>
        )}
      </Panel>
    </Shell>
  );
}
