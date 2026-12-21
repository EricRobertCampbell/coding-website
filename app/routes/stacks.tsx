import { Link } from "react-router";
import { Panel, Shell, buttonClass, stackCardClass } from "~/components/shell";
import { requireUser } from "~/lib/session.server";
import { studyableStacks } from "~/lib/study.server";
import type { Route } from "./+types/stacks";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  return { user, stacks: await studyableStacks(user.id) };
}

export default function Stacks({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Stacks" user={loaderData.user}>
      <p className="mb-4">
        <Link className={buttonClass} to="/stacks/new">
          Create a stack
        </Link>
      </p>
      {loaderData.stacks.length === 0 ? (
        <Panel>
          <p>No stacks yet. Create a private or public stack to begin.</p>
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
