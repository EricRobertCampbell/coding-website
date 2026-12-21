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
      "That invitation link is not valid. Please ask the teacher for a new link.",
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
    return { error: "That invitation link is not valid. Please ask the teacher for a new link." };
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
          : "This invitation could not be accepted. Please sign in with the invited email and try again.",
    };
  }
  throw redirect(`/classes/${current.classId}`);
}

export default function InvitePage({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="A class invitation awaits" user={loaderData.user}>
      <Panel>
        <p className="mb-4">
          This invitation is for {loaderData.invite.email}. Please sign in with
          that email, then accept it. If you do not yet have an account, create
          one with the same address, then return to this page.
        </p>
        {actionData?.error ? <p role="alert">{actionData.error}</p> : null}
        {loaderData.user ? (
          <Form method="post">
            <button className={buttonClass} type="submit">
              Accept this invitation
            </button>
          </Form>
        ) : (
          <p>
            Please <a href="/login">sign in</a> or{" "}
            <a href="/signup">create an account</a>, then return here to accept.
          </p>
        )}
      </Panel>
    </Shell>
  );
}
