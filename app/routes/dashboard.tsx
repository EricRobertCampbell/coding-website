import { Link } from "react-router";
import { Panel, Shell, buttonClass, stackCardClass } from "~/components/shell";
import { requireUser } from "~/lib/session.server";
import { applyDailyGrant, latentStats } from "~/lib/study.server";
import type { Route } from "./+types/dashboard";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const grant = await applyDailyGrant(user.id);
  const stats = await latentStats(user.id);
  return { user, grant, stats };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Your latent stats" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          Today’s login is worth {loaderData.grant.granted} new cards. These
          estimates are the model’s chance that you know each stack.
        </p>
        {loaderData.stats.length === 0 ? (
          <p>
            You have no stacks yet. <Link to="/stacks/new">Create a stack</Link> or
            open a public one.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {loaderData.stats.map((stat) => (
              <li key={stat.stackId} className={stackCardClass}>
                <strong className="block text-sky-800">{stat.title}</strong>
                <span className="mt-1 block">
                  {(stat.latent * 100).toFixed(0)}% estimated success across{" "}
                  {stat.cardCount} {stat.cardCount === 1 ? "card" : "cards"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6">
          <Link className={buttonClass} to="/study">
            Choose what to study
          </Link>
        </p>
      </Panel>
    </Shell>
  );
}
