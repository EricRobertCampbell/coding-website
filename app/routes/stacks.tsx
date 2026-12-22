import { Form, Link, redirect } from "react-router";
import { and, eq, ilike } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass, stackCardLinkClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { stack, stackClip } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import { latentStats, studyableStacks } from "~/lib/study.server";
import type { Route } from "./+types/stacks";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim();
  const stats = await latentStats(user.id);
  const stacks = await studyableStacks(user.id);
  const latentById = new Map(stats.map((stat) => [stat.stackId, stat.latent]));
  const heldIds = new Set(stacks.map((item) => item.id));
  const db = await getDb();
  const matches =
    query.length === 0
      ? []
      : await db
          .select()
          .from(stack)
          .where(
            and(
              eq(stack.visibility, "public"),
              ilike(stack.title, `%${escapeLike(query)}%`),
            ),
          );
  return {
    user,
    query,
    stacks: leastLikelyFirst(
      stacks.map((item) => ({
        ...item,
        latent: latentById.get(item.id) ?? 0.5,
      })),
    ),
    results: matches
      .filter((item) => item.ownerId !== user.id)
      .sort((left, right) => left.title.localeCompare(right.title))
      .map((item) => ({
        ...item,
        clipped: heldIds.has(item.id),
      })),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const stackId = String(form.get("stackId") ?? "");
  const query = String(form.get("q") ?? "").trim();
  const db = await getDb();
  const [current] = await db.select().from(stack).where(eq(stack.id, stackId)).limit(1);
  if (!current || current.visibility !== "public" || current.ownerId === user.id) {
    return { error: "That public stack could not be clipped. Search again and try another." };
  }
  await db
    .insert(stackClip)
    .values({ userId: user.id, stackId: current.id })
    .onConflictDoNothing();
  const next = query ? `/stacks?q=${encodeURIComponent(query)}` : "/stacks";
  throw redirect(next);
}

function escapeLike(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

export default function Stacks({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="Your stacks of knowledge cards" user={loaderData.user}>
      <p className="mb-4">
        <Link className={buttonClass} to="/stacks/new">
          Create a stack
        </Link>
      </p>
      <Panel>
        <Form method="get" className="mb-4">
          <Field
            label="Search public stacks"
            hint="Find a public stack by name, then clip it to keep it with your stacks."
          >
            <input
              className={inputClass}
              type="search"
              name="q"
              defaultValue={loaderData.query}
            />
          </Field>
          <button className={buttonClass} type="submit">
            Search
          </button>
        </Form>
        {actionData?.error ? (
          <p className="mb-4 font-semibold text-rose-700" role="alert">
            {actionData.error}
          </p>
        ) : null}
        {loaderData.query ? (
          <div className="mb-6">
            <h2 className="mb-2 font-black">Search results</h2>
            {loaderData.results.length === 0 ? (
              <p>No public stacks match that search.</p>
            ) : (
              <ul className="grid gap-3">
                {loaderData.results.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-bold text-sky-800">{item.title}</span>
                    {item.clipped ? (
                      <span className="font-semibold">Clipped</span>
                    ) : (
                      <Form method="post">
                        <input type="hidden" name="stackId" value={item.id} />
                        <input type="hidden" name="q" value={loaderData.query} />
                        <button className={buttonClass} type="submit">
                          Clip
                        </button>
                      </Form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
        {loaderData.stacks.length === 0 ? (
          <p>
            You have no stacks yet. Create a private or public stack, or search
            for a public stack and clip it.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {loaderData.stacks.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/stacks/${item.id}`}
                  className={`stack-card-link ${stackCardLinkClass}`}
                >
                  <span className="block text-lg font-black text-sky-800">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-slate-600">
                    {item.visibility} stack
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Shell>
  );
}
