import { Link } from "react-router";
import { Panel, Shell, buttonClass } from "~/components/shell";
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
      <Panel>
        {loaderData.stacks.length === 0 ? (
          <p>No stacks yet. Create a private or public stack to begin.</p>
        ) : (
          <ul className="space-y-2">
            {loaderData.stacks.map((stack) => (
              <li key={stack.id}>
                <Link to={`/stacks/${stack.id}`}>
                  {stack.title} ({stack.visibility})
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Shell>
  );
}
