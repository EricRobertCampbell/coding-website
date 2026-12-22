import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, checkboxClass, inputClass, stackCardInteractiveClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { intention, profile, stack, stackClip } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import {
  applyDailyGrant,
  latentStats,
  setStudyIntention,
  studyableStacks,
} from "~/lib/study.server";
import type { Route } from "./+types/study";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  await applyDailyGrant(user.id);
  const stacks = await studyableStacks(user.id);
  const stats = await latentStats(user.id);
  const latentById = new Map(stats.map((stat) => [stat.stackId, stat.latent]));
  const countById = new Map(stats.map((stat) => [stat.stackId, stat.cardCount]));
  const db = await getDb();
  const chosen = await db
    .select()
    .from(intention)
    .where(eq(intention.userId, user.id));
  const ordered = leastLikelyFirst(
    stacks.map((stack) => ({
      ...stack,
      latent: latentById.get(stack.id) ?? 0.5,
      cardCount: countById.get(stack.id) ?? 0,
    })),
  );
  const heldIds = new Set(stacks.map((item) => item.id));
  const publicStacks = await db.select().from(stack);
  return {
    user,
    stacks: [
      ...ordered.filter((item) => item.cardCount > 0),
      ...ordered.filter((item) => item.cardCount === 0),
    ],
    choices: publicStacks
      .filter(
        (item) =>
          item.visibility === "public" &&
          item.ownerId !== user.id &&
          !heldIds.has(item.id),
      )
      .sort((left, right) => left.title.localeCompare(right.title)),
    chosen: chosen.map((row) => row.stackId),
    profile: user.profile,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const db = await getDb();
  if (String(form.get("intent") ?? "") === "clip") {
    const stackId = String(form.get("stackId") ?? "");
    const [current] = await db.select().from(stack).where(eq(stack.id, stackId)).limit(1);
    if (current && current.visibility === "public" && current.ownerId !== user.id) {
      await db
        .insert(stackClip)
        .values({ userId: user.id, stackId: current.id })
        .onConflictDoNothing();
    }
    throw redirect("/study");
  }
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
  throw redirect("/review");
}

export default function Study({ loaderData }: Route.ComponentProps) {
  const ready = loaderData.stacks.filter((stack) => stack.cardCount > 0);
  const empty = loaderData.stacks.filter((stack) => stack.cardCount === 0);
  const featured = ready[0];
  const otherReady = ready.slice(1);

  return (
    <Shell
      title={featured ? `Study ${featured.title}!` : "What would you most like to study today?"}
      titleClassName="mb-6 text-5xl font-black text-sky-800 sm:text-6xl"
      user={loaderData.user}
    >
      <Panel>
        {loaderData.stacks.length === 0 ? (
          <div>
            <p className="mb-4">
              <Link className={buttonClass} to="/stacks/new">
                Create your own stack
              </Link>
            </p>
            {loaderData.choices.length === 0 ? (
              <p>No public stacks are available to choose yet.</p>
            ) : (
              <ul className="grid gap-3">
                {loaderData.choices.map((item) => (
                  <li
                    key={item.id}
                    className={`${stackCardInteractiveClass} flex flex-wrap items-center justify-between gap-3`}
                  >
                    <span className="font-semibold">{item.title}</span>
                    <Form method="post">
                      <input type="hidden" name="intent" value="clip" />
                      <input type="hidden" name="stackId" value={item.id} />
                      <button className={buttonClass} type="submit">
                        Choose this stack
                      </button>
                    </Form>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <Form method="post">
            {featured ? (
              <div className={`${stackCardInteractiveClass} mb-6`}>
                <label className="flex items-center gap-6">
                  <input
                    className="size-24 shrink-0 accent-fuchsia-600 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
                    type="checkbox"
                    name="stackId"
                    value={featured.id}
                    defaultChecked
                  />
                  <span className="text-3xl font-black text-sky-800">{featured.title}</span>
                </label>
              </div>
            ) : null}
            {otherReady.length > 0 || empty.length > 0 ? (
              <fieldset className="mb-6">
                <legend className="mb-2 font-bold">Other stacks</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {otherReady.map((stack) => (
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
                    </div>
                  ))}
                  {empty.map((stack) => (
                    <div key={stack.id} className={stackCardInteractiveClass}>
                      <p className="font-semibold">{stack.title}</p>
                      <p className="mt-2 text-sm">
                        Cards must be added to this deck before it can be studied.{" "}
                        <Link className="font-bold text-fuchsia-700 underline" to={`/stacks/${stack.id}`}>
                          Add cards
                        </Link>
                      </p>
                    </div>
                  ))}
                </div>
              </fieldset>
            ) : null}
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
            <button className={buttonClass} type="submit">
              Begin the review
            </button>
          </Form>
        )}
      </Panel>
    </Shell>
  );
}
