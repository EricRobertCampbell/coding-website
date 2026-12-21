import { Link } from "react-router";
import { Panel, Shell, buttonClass, stackCardClass } from "~/components/shell";
import { requireUser } from "~/lib/session.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import { latentStats, studyableStacks } from "~/lib/study.server";
import type { Route } from "./+types/stacks";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const stats = await latentStats(user.id);
  const stacks = await studyableStacks(user.id);
  const latentById = new Map(stats.map((stat) => [stat.stackId, stat.latent]));
  return {
    user,
    stacks: leastLikelyFirst(
      stacks.map((stack) => ({
        ...stack,
        latent: latentById.get(stack.id) ?? 0.5,
      })),
    ),
  };
}

export default function Stacks({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Your stacks of knowledge cards" user={loaderData.user}>
      <p className="mb-4">
        A stack is a course of cards. You may keep it private, or make it public
        so other signed-in learners may study it too.
      </p>
      <p className="mb-4">
        <Link className={buttonClass} to="/stacks/new">
          Create a stack
        </Link>
      </p>
      {loaderData.stacks.length === 0 ? (
        <Panel>
          <p>
            You have no stacks yet. Create a private or public stack, then add
            cards in the Anki manner: a front, a back, and, if you wish, an
            image or a sound.
          </p>
        </Panel>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {loaderData.stacks.map((stack) => (
            <li key={stack.id}>
              <Link
                to={`/stacks/${stack.id}`}
                className={`${stackCardClass} block focus-visible:ring-4 focus-visible:ring-amber-300`}
              >
                <span className="block text-lg font-black text-sky-800">
                  {stack.title}
                </span>
                <span className="mt-1 block text-sm font-semibold text-slate-600">
                  {stack.visibility} stack
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
