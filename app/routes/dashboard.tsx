import { Link } from "react-router";
import { Panel, Shell, buttonClass, stackCardClass } from "~/components/shell";
import { requireUser } from "~/lib/session.server";
import { rankingPercents } from "~/lib/comparison";
import {
  comparisonStackEstimates,
  groupEstimateForStack,
} from "~/lib/comparison.server";
import { leastLikelyFirst, stackEstimateDisplay } from "~/lib/stack-estimate";
import { applyDailyGrant, latentStats } from "~/lib/study.server";
import type { Route } from "./+types/dashboard";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const grant = await applyDailyGrant(user.id);
  const stats = await latentStats(user.id);
  const peers = await comparisonStackEstimates(
    user.id,
    user.profile.comparisonMode,
  );
  return {
    user,
    grant,
    stats: leastLikelyFirst(
      stats.map((stat) => {
        const group = peers ? groupEstimateForStack(peers, stat.stackId) : null;
        return {
          ...stat,
          ranking: group === null ? null : rankingPercents(stat.latent, group),
        };
      }),
    ),
  };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Your progress, estimated with care" user={loaderData.user}>
      <Panel>
        {loaderData.stats.length === 0 ? (
          <p>
            You have no stacks yet. <Link to="/stacks/new">Create a stack</Link>,
            or open a public one, then return here to see your estimates.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {loaderData.stats.map((stat) => {
              const estimate = stackEstimateDisplay(stat.reviewCount, stat.latent);
              return (
                <li key={stat.stackId} className={stackCardClass}>
                  <strong className="block text-sky-800">{stat.title}</strong>
                  {stat.ranking ? (
                    <p className="mt-1 text-sm font-semibold">
                      Ranking: {stat.ranking}
                    </p>
                  ) : null}
                  {estimate.kind === "incomplete" ? (
                    <div className="mt-2">
                      <p className="font-semibold text-amber-800" role="status">
                        Incomplete
                      </p>
                      <Link
                        className="mt-2 inline-block font-semibold text-fuchsia-700 underline"
                        to={
                          stat.cardCount === 0
                            ? `/stacks/${stat.stackId}`
                            : "/study"
                        }
                      >
                        Add more data
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-2">
                      <div
                        className="h-3 overflow-hidden rounded-full bg-slate-100"
                        role="meter"
                        aria-label={`${stat.title} estimated correct cards`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={estimate.percent}
                      >
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${estimate.percent}%` }}
                        />
                      </div>
                      <p className="mt-1 text-sm font-semibold">
                        {estimate.percent}% estimated correct
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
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
