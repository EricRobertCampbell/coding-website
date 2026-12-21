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
  return {
    user,
    curricula: await db.select().from(curriculum),
    outcomes: await db.select().from(outcome),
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
        ) : null}
        {loaderData.curricula.map((item) => (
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
