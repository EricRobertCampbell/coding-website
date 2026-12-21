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
    return { error: "Give the stack a title, then save it again." };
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
    <Shell title="Create a stack" user={loaderData.user}>
      <Panel>
        <Form method="post">
          <Field label="Title">
            <input className={inputClass} name="title" required />
          </Field>
          <Field label="Visibility">
            <select className={inputClass} name="visibility" defaultValue="private">
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </Field>
          {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
          <button className={buttonClass} type="submit">
            Save stack
          </button>
        </Form>
      </Panel>
    </Shell>
  );
}
