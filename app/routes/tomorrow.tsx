import { Link } from "react-router";
import { Panel, Shell, knowledgeCardClass } from "~/components/shell";
import { requireUser } from "~/lib/session.server";
import { tomorrowCardForecast } from "~/lib/study.server";
import { appearancePercent } from "~/lib/tomorrow";
import type { Route } from "./+types/tomorrow";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const forecast = await tomorrowCardForecast(user.id, user.role);
  return { user, forecast };
}

export default function Tomorrow({ loaderData }: Route.ComponentProps) {
  const { forecast } = loaderData;
  return (
    <Shell title="Cards you may see tomorrow" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          Each card shows the chance it appears tomorrow. That chance follows
          the same probability the scheduler uses: a weaker card, or a card
          with a short Yes streak, is more likely to return. A card you keep
          missing can come back so often that other cards become less likely.
          The list starts with the cards most likely to appear.
        </p>
        <p className="mb-4">
          {forecast.usedIntention
            ? "The forecast uses the stacks you currently intend to study."
            : "No study stacks are chosen yet, so the forecast uses every stack you can study."}{" "}
          It assumes you sign in tomorrow, so a new day of cards can be
          granted.
        </p>
        {forecast.cards.length === 0 ? (
          <p>
            There are no cards to forecast yet.{" "}
            <Link to="/stacks">Open a stack</Link> and add cards, then return
            here to see tomorrow’s chances.
          </p>
        ) : (
          <ol className="grid gap-2">
            {forecast.cards.map((item, index) => (
              <li
                key={item.id}
                className={`${knowledgeCardClass} grid gap-1 sm:grid-cols-[1fr_auto] sm:items-baseline`}
              >
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  <span className="font-black text-sky-800">{index + 1}.</span>
                  <span className="font-semibold">
                    {item.frontText || "(no front text yet)"}
                  </span>
                  <span className="text-slate-600">{item.stackTitle}</span>
                </div>
                <span className="font-bold text-fuchsia-800 sm:text-right">
                  {appearancePercent(item.seenProbability)} chance tomorrow
                </span>
                <span className="text-sm text-slate-600 sm:col-span-2">
                  Estimated chance of being correct tomorrow:{" "}
                  {Math.round(item.latent * 100)}%
                </span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </Shell>
  );
}
