import { Form, redirect } from "react-router";
import { and, eq } from "drizzle-orm";
import { Panel, Shell, buttonClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, invite } from "~/db/schema";
import { acceptInvite } from "~/lib/invites";
import { getSessionUser, requireUser } from "~/lib/session.server";
import type { Route } from "./+types/invite";

export async function loader({ request, params }: Route.LoaderArgs) {
  const db = await getDb();
  const [current] = await db
    .select()
    .from(invite)
    .where(eq(invite.token, params.token))
    .limit(1);
  if (!current) {
    throw new Response(
      "That invite link is not valid. Ask the teacher for a new link.",
      { status: 404 },
    );
  }
  return { invite: current, user: await getSessionUser(request) };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [current] = await db
    .select()
    .from(invite)
    .where(eq(invite.token, params.token))
    .limit(1);
  if (!current) {
    return { error: "That invite link is not valid. Ask the teacher for a new link." };
  }
  const [membership] = await db
    .select()
    .from(classMember)
    .where(
      and(eq(classMember.classId, current.classId), eq(classMember.userId, user.id)),
    )
    .limit(1);
  try {
    const result = acceptInvite({
      inviteEmail: current.email,
      accountEmail: user.email,
      accountExists: true,
      alreadyMember: Boolean(membership),
    });
    if (result.addMembership) {
      await db.insert(classMember).values({
        classId: current.classId,
        userId: user.id,
      });
    }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "This invite could not be accepted. Sign in with the invited email and try again.",
    };
  }
  throw redirect(`/classes/${current.classId}`);
}

export default function InvitePage({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="Class invite" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          This invite is for {loaderData.invite.email}. Sign in with that email,
          then accept it.
        </p>
        {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
        {loaderData.user ? (
          <Form method="post">
            <button className={buttonClass} type="submit">
              Accept invite
            </button>
          </Form>
        ) : (
          <p>
            <a href="/login">Log in</a> or <a href="/signup">sign up</a> first.
          </p>
        )}
      </Panel>
    </Shell>
  );
}
