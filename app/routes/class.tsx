import { Form, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, classStack, classroom, invite, stack } from "~/db/schema";
import { canManageClass } from "~/lib/access";
import { createId } from "~/lib/ids";
import { requireUser } from "~/lib/session.server";
import type { Route } from "./+types/class";

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [current] = await db
    .select()
    .from(classroom)
    .where(eq(classroom.id, params.classId))
    .limit(1);
  if (!current) {
    throw new Response("That class was not found. Please open Classes and choose another.", {
      status: 404,
    });
  }
  const members = await db
    .select()
    .from(classMember)
    .where(eq(classMember.classId, current.id));
  const isMember = members.some((row) => row.userId === user.id);
  const canManage = canManageClass({
    role: user.role,
    userId: user.id,
    teacherId: current.teacherId,
  });
  if (!canManage && !isMember) {
    throw new Response(
      "You are not in that class. Please ask the teacher for an invitation link.",
      { status: 403 },
    );
  }
  const invites = canManage
    ? await db.select().from(invite).where(eq(invite.classId, current.id))
    : [];
  const stacks = await db.select().from(stack).where(eq(stack.ownerId, user.id));
  return { user, classroom: current, members, invites, stacks, canManage };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [current] = await db
    .select()
    .from(classroom)
    .where(eq(classroom.id, params.classId))
    .limit(1);
  if (
    !current ||
    !canManageClass({
      role: user.role,
      userId: user.id,
      teacherId: current.teacherId,
    })
  ) {
    throw new Response(
      "Only this class’s teacher or an administrator may change it. Please open one of your classes instead.",
      { status: 403 },
    );
  }
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  if (intent === "invite") {
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    if (!email) return { error: "Please enter the learner’s email, then create the invitation again." };
    await db.insert(invite).values({
      id: createId(),
      classId: current.id,
      email,
      token: createId(),
    });
  }
  if (intent === "assign") {
    const stackId = String(form.get("stackId") ?? "");
    if (stackId) {
      await db.insert(classStack).values({ classId: current.id, stackId });
    }
  }
  throw redirect(`/classes/${current.id}`);
}

export default function ClassPage({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title={loaderData.classroom.name} user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          This class has {loaderData.members.length}{" "}
          {loaderData.members.length === 1 ? "member" : "members"}. Members may
          study the stacks assigned here, and class comparison lists those
          learners by email.
        </p>
        {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
        {loaderData.canManage ? (
          <>
            <Form method="post" className="mb-6">
              <input type="hidden" name="intent" value="invite" />
              <Field
                label="Email of the learner to invite"
                hint="The invitation belongs to this address. The learner must sign in with the same email."
              >
                <input className={inputClass} type="email" name="email" />
              </Field>
              <button className={buttonClass} type="submit">
                Create an invitation link
              </button>
            </Form>
            <h2 className="mb-2 font-black">Invitations already prepared</h2>
            <ul className="mb-6">
              {loaderData.invites.length === 0 ? (
                <li>No invitations have been created yet.</li>
              ) : (
                loaderData.invites.map((item) => (
                  <li key={item.id}>
                    {item.email}: /invite/{item.token}
                  </li>
                ))
              )}
            </ul>
            <Form method="post">
              <input type="hidden" name="intent" value="assign" />
              <Field
                label="Assign one of your stacks"
                hint="Assigned stacks become available to members of this class."
              >
                <select className={inputClass} name="stackId">
                  {loaderData.stacks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Assign this stack
              </button>
            </Form>
          </>
        ) : (
          <p>
            You are a member of this class. Study the assigned stacks, then
            return when you wish to compare progress with classmates.
          </p>
        )}
      </Panel>
    </Shell>
  );
}
