import { Form } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, checkboxClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { profile, stage, user as userTable } from "~/db/schema";
import { requireAdmin } from "~/lib/session.server";
import type { Route } from "./+types/admin";

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await requireAdmin(request);
  const db = await getDb();
  const profiles = await db.select().from(profile);
  const users = await db.select().from(userTable);
  const stages = await db.select().from(stage);
  return { user: admin, profiles, users, stages };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const form = await request.formData();
  const db = await getDb();
  const intent = String(form.get("intent") ?? "");
  if (intent === "role") {
    const userId = String(form.get("userId") ?? "");
    const role = String(form.get("role") ?? "public");
    if (userId && (role === "admin" || role === "teacher" || role === "public")) {
      await db.update(profile).set({ role }).where(eq(profile.userId, userId));
    }
  }
  if (intent === "stage") {
    const key = String(form.get("key") ?? "");
    const enabled = form.get("enabled") === "on";
    if (key) {
      await db.update(stage).set({ enabled }).where(eq(stage.key, key));
    }
  }
  return null;
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Administration of the whole library" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          An administrator may change every role and may open or close a stage
          for the whole site. A public learner controls little; a teacher
          controls the classes they keep. Please change a role with care.
        </p>
        <h2 className="mb-3 text-xl font-black">Roles</h2>
        {loaderData.profiles.map((item) => {
          const account = loaderData.users.find((row) => row.id === item.userId);
          return (
            <Form method="post" key={item.userId} className="mb-3 flex flex-wrap gap-2">
              <input type="hidden" name="intent" value="role" />
              <input type="hidden" name="userId" value={item.userId} />
              <span>{account?.email}</span>
              <select className={inputClass} name="role" defaultValue={item.role}>
                <option value="public">Public</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Administrator</option>
              </select>
              <button className={buttonClass} type="submit">
                Save this role
              </button>
            </Form>
          );
        })}
        <h2 className="mb-3 mt-6 text-xl font-black">Site stages</h2>
        <p className="mb-3">
          Closing a stage here removes it for every account until you open it
          again. Learners may still turn an open stage off for themselves.
        </p>
        {loaderData.stages.map((item) => (
          <Form method="post" key={item.key} className="mb-3">
            <input type="hidden" name="intent" value="stage" />
            <input type="hidden" name="key" value={item.key} />
            <label className="flex items-center gap-2 font-semibold">
              <input className={checkboxClass} type="checkbox" name="enabled" defaultChecked={item.enabled} />
              {item.label}
            </label>
            <button className={buttonClass} type="submit">
              Save this stage
            </button>
          </Form>
        ))}
      </Panel>
    </Shell>
  );
}
