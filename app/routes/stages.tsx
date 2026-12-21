import { Form } from "react-router";
import { eq } from "drizzle-orm";
import { Panel, Shell, buttonClass, checkboxClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { profileStage, stage } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import type { Route } from "./+types/stages";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const stages = await db.select().from(stage);
  const toggles = await db
    .select()
    .from(profileStage)
    .where(eq(profileStage.userId, user.id));
  return { user, stages, toggles };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const db = await getDb();
  const stages = await db.select().from(stage);
  for (const item of stages) {
    if (!item.enabled) continue;
    const enabled = form.get(item.key) === "on";
    await db
      .insert(profileStage)
      .values({ userId: user.id, stageKey: item.key, enabled })
      .onConflictDoUpdate({
        target: [profileStage.userId, profileStage.stageKey],
        set: { enabled },
      });
  }
  return null;
}

export default function Stages({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Choose which stages you wish to use" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          Stages are optional rooms beside the study loop: comparison,
          curriculum links, and payments. You may turn a stage on or off for
          your own account. A public learner may change nothing else here. If an
          administrator has closed a stage for the whole site, that choice stays
          closed until the administrator opens it again.
        </p>
        <Form method="post">
          {loaderData.stages.map((item) => {
            const toggle = loaderData.toggles.find((row) => row.stageKey === item.key);
            const checked = item.enabled && (toggle?.enabled ?? true);
            return (
              <label key={item.key} className="mb-3 flex items-center gap-2 font-semibold">
                <input
                  className={checkboxClass}
                  type="checkbox"
                  name={item.key}
                  defaultChecked={checked}
                  disabled={!item.enabled}
                />
                {item.label}
                {!item.enabled ? " This stage is turned off by an administrator." : ""}
              </label>
            );
          })}
          <button className={buttonClass} type="submit">
            Save these stage choices
          </button>
        </Form>
      </Panel>
    </Shell>
  );
}
