import { Panel, Shell } from "~/components/shell";
import { getDb } from "~/db/client";
import { curriculum, outcome } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { stageEnabledFor } from "~/lib/stages.server";
import type { Route } from "./+types/curriculum";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (!(await stageEnabledFor(user.id, "curriculum"))) {
    return { user, curricula: [], outcomes: [], stageOff: true };
  }
  const db = await getDb();
  const curricula = await db.select().from(curriculum);
  const outcomes = await db.select().from(outcome);
  return {
    user,
    curricula: curricula.sort((left, right) => left.name.localeCompare(right.name)),
    outcomes: outcomes.sort((left, right) => left.id.localeCompare(right.id)),
    stageOff: false,
  };
}

export default function Curriculum({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Curriculum" user={loaderData.user}>
      <Panel>
        {loaderData.stageOff ? (
          <p>
            Curriculum links are turned off. Turn the curriculum stage back on,
            then return to this page.
          </p>
        ) : (
          <p className="mb-4">
            A card, a set of cards, or a stack may link to a curriculum or to a
            specific part of one. The prepared examples are classification 3.1 of
            the Alberta programming curriculum and the specific outcomes of
            Alberta Mathematics 30-1, 30-2 and 30-3.
          </p>
        )}
        {loaderData.stageOff
          ? null
          : loaderData.curricula.map((item) => (
              <section key={item.id} className="mb-4">
                <h2 className="text-xl font-black">{item.name}</h2>
                <ul>
                  {loaderData.outcomes
                    .filter((row) => row.curriculumId === item.id)
                    .map((row) => (
                      <li key={row.id}>
                        {row.code} {row.title}
                      </li>
                    ))}
                </ul>
              </section>
            ))}
      </Panel>
    </Shell>
  );
}
