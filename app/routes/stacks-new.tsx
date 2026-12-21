import { Form, redirect } from "react-router";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { stack } from "~/db/schema";
import { createId } from "~/lib/ids";
import { requireUser } from "~/lib/session.server";
import type { Route } from "./+types/stacks-new";

export async function loader({ request }: Route.LoaderArgs) {
  return { user: await requireUser(request) };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const visibility = String(form.get("visibility") ?? "private");
  if (!title) {
    return { error: "Please give the stack a title, then save it again." };
  }
  const id = createId();
  const db = await getDb();
  await db.insert(stack).values({
    id,
    ownerId: user.id,
    title,
    visibility: visibility === "public" ? "public" : "private",
  });
  throw redirect(`/stacks/${id}`);
}

export default function NewStack({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="Create a new stack" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          Give the stack a clear title, then choose whether it is private or
          public. A private stack remains yours. A public stack may be found and
          studied by other signed-in learners. You may add cards, sets, and
          curriculum links after the stack is saved.
        </p>
        <Form method="post">
          <Field
            label="Title"
            hint="A title such as Computer Science 3 requirement analysis helps you recognize the stack later."
          >
            <input className={inputClass} name="title" required />
          </Field>
          <Field
            label="Visibility"
            hint="Private stacks stay with the owner. Public stacks are open to other learners."
          >
            <select className={inputClass} name="visibility" defaultValue="private">
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </Field>
          {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
          <button className={buttonClass} type="submit">
            Save this stack
          </button>
        </Form>
      </Panel>
    </Shell>
  );
}
