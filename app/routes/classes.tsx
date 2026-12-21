import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, classroom } from "~/db/schema";
import { createId } from "~/lib/ids";
import { requireUser } from "~/lib/session.server";
import type { Route } from "./+types/classes";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const taught =
    user.role === "admin"
      ? await db.select().from(classroom)
      : await db.select().from(classroom).where(eq(classroom.teacherId, user.id));
  const memberships = await db
    .select()
    .from(classMember)
    .where(eq(classMember.userId, user.id));
  const joined = [];
  for (const membership of memberships) {
    const [row] = await db
      .select()
      .from(classroom)
      .where(eq(classroom.id, membership.classId))
      .limit(1);
    if (row) joined.push(row);
  }
  return { user, taught, joined };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  if (user.role !== "teacher" && user.role !== "admin") {
    return {
      error:
        "Only a teacher or an administrator may create a class. Please ask an administrator to change your role if you teach.",
    };
  }
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return { error: "Please name the class, then save it again." };
  const id = createId();
  const db = await getDb();
  await db.insert(classroom).values({ id, teacherId: user.id, name });
  throw redirect(`/classes/${id}`);
}

export default function Classes({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="Classes, for shared study" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          A class gathers learners around a teacher. The teacher may invite
          members and assign stacks. The site still works without a teacher: a
          public learner may study alone.
        </p>
        {loaderData.user.role === "teacher" || loaderData.user.role === "admin" ? (
          <Form method="post" className="mb-6">
            <Field
              label="Name of the new class"
              hint="Choose a name the learners will recognize, such as Period 3 programming."
            >
              <input className={inputClass} name="name" />
            </Field>
            {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
            <button className={buttonClass} type="submit">
              Create this class
            </button>
          </Form>
        ) : (
          <p className="mb-4">
            You may join a class from an invitation link a teacher has sent.
          </p>
        )}
        <h2 className="font-black">Your classes</h2>
        <ul>
          {[...loaderData.taught, ...loaderData.joined].length === 0 ? (
            <li>No classes are listed yet.</li>
          ) : (
            [...loaderData.taught, ...loaderData.joined].map((item) => (
              <li key={item.id}>
                <Link to={`/classes/${item.id}`}>{item.name}</Link>
              </li>
            ))
          )}
        </ul>
      </Panel>
    </Shell>
  );
}
