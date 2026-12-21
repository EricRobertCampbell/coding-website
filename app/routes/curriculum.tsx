import { Panel, Shell } from "~/components/shell";
import { readCurriculumFromDb } from "~/lib/curriculum.server";
import { requireUser } from "~/lib/session.server";
import { stageEnabledFor } from "~/lib/stages.server";
import type { Route } from "./+types/curriculum";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (!(await stageEnabledFor(user.id, "curriculum"))) {
    return { user, curricula: [], outcomes: [], stageOff: true };
  }
  const catalog = await readCurriculumFromDb();
  return {
    user,
    curricula: catalog.curricula,
    outcomes: catalog.outcomes,
    stageOff: false,
  };
}

export default function Curriculum({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Curriculum outcomes you may study toward" user={loaderData.user}>
      <Panel>
        {loaderData.stageOff ? (
          <p>
            Curriculum links are turned off. Please turn the curriculum stage
            back on, then return to this page.
          </p>
        ) : (
          <>
            {loaderData.curricula.length === 0 ? (
              <p>The database has no curriculum rows yet.</p>
            ) : null}
            {loaderData.curricula.map((item) => (
              <section key={item.id} className="mb-4">
                <h2 className="text-xl font-black">{item.name}</h2>
                {loaderData.outcomes.filter((row) => row.curriculumId === item.id)
                  .length === 0 ? (
                  <p>This curriculum is stored as a top-level curriculum.</p>
                ) : (
                  <ul>
                    {loaderData.outcomes
                      .filter((row) => row.curriculumId === item.id)
                      .map((row) => (
                        <li key={row.id}>
                          {row.code} {row.title}
                        </li>
                      ))}
                  </ul>
                )}
              </section>
            ))}
          </>
        )}
      </Panel>
    </Shell>
  );
}
