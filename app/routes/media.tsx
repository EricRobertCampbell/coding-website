import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { getDb } from "~/db/client";
import { card, cardMedia, stack } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { userCanStudyStack } from "~/lib/study.server";
import type { Route } from "./+types/media";

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [media] = await db
    .select()
    .from(cardMedia)
    .where(eq(cardMedia.id, params.mediaId))
    .limit(1);
  if (!media) {
    throw new Response("That file is missing. Please open the card again or upload a new file.", {
      status: 404,
    });
  }
  const [currentCard] = await db.select().from(card).where(eq(card.id, media.cardId)).limit(1);
  const [currentStack] = currentCard
    ? await db.select().from(stack).where(eq(stack.id, currentCard.stackId)).limit(1)
    : [];
  if (!currentStack || !(await userCanStudyStack(user.id, user.role, currentStack))) {
    throw new Response("You cannot open that file. Please ask the stack owner to share the stack.", {
      status: 403,
    });
  }
  const bytes = await readFile(media.path);
  return new Response(bytes, {
    headers: { "Content-Type": media.mime },
  });
}
