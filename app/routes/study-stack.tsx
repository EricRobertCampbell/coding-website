import { redirect } from "react-router";
import { requireUser } from "~/lib/session.server";
import { applyDailyGrant, beginStudyOfStack } from "~/lib/study.server";
import type { Route } from "./+types/study-stack";

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  await applyDailyGrant(user.id);
  const started = await beginStudyOfStack({
    userId: user.id,
    role: user.role,
    stackId: params.stackId,
  });
  if (started.kind === "empty") {
    throw redirect(`/stacks/${started.stackId}`);
  }
  throw redirect("/review");
}
