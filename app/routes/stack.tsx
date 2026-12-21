import { Form, Link, redirect } from "react-router";
import { and, eq } from "drizzle-orm";
import { unlink } from "node:fs/promises";
import { Field, Panel, Shell, buttonClass, inputClass, knowledgeCardClass, stackCardClass } from "~/components/shell";
import { getDb } from "~/db/client";
import {
  card,
  cardCurriculum,
  cardMedia,
  cardOutcome,
  cardSet,
  cardSetCurriculum,
  cardSetOutcome,
  stack,
  stackCurriculum,
  stackOutcome,
} from "~/db/schema";
import { canEditStack } from "~/lib/access";
import { readCurriculumFromDb } from "~/lib/curriculum.server";
import { createId } from "~/lib/ids";
import { saveCardFile } from "~/lib/media.server";
import { stackOutcomeIds } from "~/lib/outcomes";
import { requireUser } from "~/lib/session.server";
import { cardsByLikelihood, userCanStudyStack } from "~/lib/study.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import type { Route } from "./+types/stack";

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [current] = await db
    .select()
    .from(stack)
    .where(eq(stack.id, params.stackId))
    .limit(1);
  if (!current || !(await userCanStudyStack(user.id, user.role, current))) {
    throw new Response(
      "That stack is private. Please ask the owner to share it, or open a public stack instead.",
      { status: 403 },
    );
  }
  const cards = leastLikelyFirst(await cardsByLikelihood(user.id, current.id));
  const sets = await db.select().from(cardSet).where(eq(cardSet.stackId, current.id));
  const { curricula, outcomes } = await readCurriculumFromDb();
  const stackLinks = await db
    .select()
    .from(stackOutcome)
    .where(eq(stackOutcome.stackId, current.id));
  const stackCurriculumLinks = await db
    .select()
    .from(stackCurriculum)
    .where(eq(stackCurriculum.stackId, current.id));
  const setLinks = [];
  const setCurriculumLinks = [];
  for (const set of sets) {
    const links = await db
      .select()
      .from(cardSetOutcome)
      .where(eq(cardSetOutcome.cardSetId, set.id));
    setLinks.push(...links.map((link) => link.outcomeId));
    const curriculumLinks = await db
      .select()
      .from(cardSetCurriculum)
      .where(eq(cardSetCurriculum.cardSetId, set.id));
    setCurriculumLinks.push(...curriculumLinks.map((link) => link.curriculumId));
  }
  const cardLinks = [];
  const cardCurriculumLinks = [];
  for (const item of cards) {
    const links = await db
      .select()
      .from(cardOutcome)
      .where(eq(cardOutcome.cardId, item.id));
    cardLinks.push(...links.map((link) => link.outcomeId));
    const curriculumLinks = await db
      .select()
      .from(cardCurriculum)
      .where(eq(cardCurriculum.cardId, item.id));
    cardCurriculumLinks.push(...curriculumLinks.map((link) => link.curriculumId));
  }
  const listed = stackOutcomeIds({
    stackOutcomeIds: stackLinks.map((link) => link.outcomeId),
    cardSetOutcomeIds: setLinks,
    cardOutcomeIds: cardLinks,
  });
  const listedCurriculumIds = stackOutcomeIds({
    stackOutcomeIds: stackCurriculumLinks.map((link) => link.curriculumId),
    cardSetOutcomeIds: setCurriculumLinks,
    cardOutcomeIds: cardCurriculumLinks,
  });
  return {
    user,
    stack: current,
    cards,
    sets,
    curricula,
    outcomes,
    listed: outcomes.filter((item) => listed.includes(item.id)),
    listedCurricula: curricula.filter((item) => listedCurriculumIds.includes(item.id)),
    canEdit: canEditStack({
      ownerId: current.ownerId,
      userId: user.id,
      role: user.role,
    }),
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const user = await requireUser(request);
  const db = await getDb();
  const [current] = await db
    .select()
    .from(stack)
    .where(eq(stack.id, params.stackId))
    .limit(1);
  if (
    !current ||
    !canEditStack({ ownerId: current.ownerId, userId: user.id, role: user.role })
  ) {
    throw new Response(
      "Only the stack owner or an administrator may edit this stack. Please open a stack you own, or ask an administrator for help.",
      { status: 403 },
    );
  }
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  try {
    if (intent === "add-set") {
      const title = String(form.get("title") ?? "").trim();
      if (!title) return { error: "Please name the card set, then save it again." };
      await db.insert(cardSet).values({
        id: createId(),
        stackId: current.id,
        title,
      });
    }
    if (intent === "add-card") {
      const cardId = createId();
      await db.insert(card).values({
        id: cardId,
        stackId: current.id,
        cardSetId: String(form.get("cardSetId") || "") || null,
        frontText: String(form.get("frontText") ?? ""),
        backText: String(form.get("backText") ?? ""),
      });
      await attachMedia(cardId, "front", form.get("frontFile"));
      await attachMedia(cardId, "back", form.get("backFile"));
      const outcomeId = String(form.get("outcomeId") ?? "");
      if (outcomeId) {
        await db.insert(cardOutcome).values({ cardId, outcomeId });
      }
      const curriculumId = String(form.get("curriculumId") ?? "");
      if (curriculumId) {
        await db.insert(cardCurriculum).values({ cardId, curriculumId });
      }
    }
    if (intent === "remove-card") {
      const cardId = String(form.get("cardId") ?? "");
      const [existing] = await db
        .select()
        .from(card)
        .where(and(eq(card.id, cardId), eq(card.stackId, current.id)))
        .limit(1);
      if (!existing) {
        return {
          error:
            "That card is not in this stack. Please refresh the page and try again.",
        };
      }
      const mediaRows = await db
        .select()
        .from(cardMedia)
        .where(eq(cardMedia.cardId, cardId));
      await db.delete(card).where(eq(card.id, cardId));
      for (const row of mediaRows) {
        await unlink(row.path).catch(() => undefined);
      }
    }
    if (intent === "link-stack") {
      const outcomeId = String(form.get("outcomeId") ?? "");
      if (outcomeId) {
        await db.insert(stackOutcome).values({ stackId: current.id, outcomeId });
      }
    }
    if (intent === "link-stack-curriculum") {
      const curriculumId = String(form.get("curriculumId") ?? "");
      if (curriculumId) {
        await db
          .insert(stackCurriculum)
          .values({ stackId: current.id, curriculumId })
          .onConflictDoNothing();
      }
    }
    if (intent === "link-set") {
      const cardSetId = String(form.get("cardSetId") ?? "");
      const outcomeId = String(form.get("outcomeId") ?? "");
      if (cardSetId && outcomeId) {
        await db.insert(cardSetOutcome).values({ cardSetId, outcomeId });
      }
    }
    if (intent === "link-set-curriculum") {
      const cardSetId = String(form.get("cardSetId") ?? "");
      const curriculumId = String(form.get("curriculumId") ?? "");
      if (cardSetId && curriculumId) {
        await db
          .insert(cardSetCurriculum)
          .values({ cardSetId, curriculumId })
          .onConflictDoNothing();
      }
    }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "The card could not be saved. Please check the files and try again.",
    };
  }
  throw redirect(`/stacks/${current.id}`);
}

async function attachMedia(cardId: string, side: string, value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return;
  const saved = await saveCardFile(value);
  if (!saved) return;
  const db = await getDb();
  await db.insert(cardMedia).values({
    id: saved.id,
    cardId,
    side,
    kind: saved.kind,
    mime: saved.mime,
    path: saved.path,
  });
}

export default function StackPage({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title={loaderData.stack.title} user={loaderData.user}>
      <section className={`${stackCardClass} mb-6`}>
        <p className="mb-4">
          {loaderData.cards.length === 0 ? (
            "Add a card below, then return here to study this stack."
          ) : (
            <Link className={buttonClass} to={`/study/${loaderData.stack.id}`}>
              Study this stack
            </Link>
          )}
        </p>
        <p className="mb-4">
          This stack is {loaderData.stack.visibility}. A card, a set of cards, or
          the stack itself may be linked to a curriculum or to a specific outcome
          stored in the database. The curricula listed here are:{" "}
          {loaderData.listedCurricula.length === 0
            ? "none yet"
            : `${loaderData.listedCurricula.map((item) => item.name).join(", ")}.`}{" "}
          The outcomes listed here are:{" "}
          {loaderData.listed.length === 0
            ? "none yet"
            : `${loaderData.listed
                .map(
                  (item) =>
                    `${item.curriculumName}, ${item.code} ${item.title}`,
                )
                .join(", ")}.`}
        </p>
        {actionData?.error ? (
          <p className="mb-4 font-semibold text-rose-700" role="alert">
            {actionData.error}
          </p>
        ) : null}
        <h2 className="mb-2 text-xl font-black">Cards in this stack</h2>
        <ul className="mb-4 grid items-start gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {loaderData.cards.length === 0 ? (
            <li>No cards have been added yet.</li>
          ) : (
            loaderData.cards.map((item) => (
              <li
                key={item.id}
                className={`${knowledgeCardClass} flex min-w-0 flex-wrap items-baseline gap-x-1.5`}
              >
                <span className="font-semibold">
                  {item.frontText || "(no front text yet)"}
                </span>
                <span className="text-slate-600">
                  {item.backText || "(no back text yet)"}
                </span>
                {loaderData.canEdit ? (
                  <Form method="post" className="mt-3">
                    <input type="hidden" name="intent" value="remove-card" />
                    <input type="hidden" name="cardId" value={item.id} />
                    <button
                      className="text-sm font-bold text-rose-700 underline decoration-rose-300 underline-offset-2 hover:text-rose-800 focus-visible:ring-4 focus-visible:ring-amber-300"
                      type="submit"
                    >
                      Remove from stack
                    </button>
                  </Form>
                ) : null}
              </li>
            ))
          )}
        </ul>
        {loaderData.canEdit ? (
          <Form
            method="post"
            encType="multipart/form-data"
            key={loaderData.cards.map((item) => item.id).join("|") || "empty"}
          >
            <input type="hidden" name="intent" value="add-card" />
            <h2 className="mb-2 text-xl font-black">Add Card</h2>
            <Field label="Front text" hint="This is the question or prompt the learner will see first.">
              <textarea className={inputClass} name="frontText" />
            </Field>
            <Field label="Back text" hint="This is the answer, revealed after the learner has considered the front.">
              <textarea className={inputClass} name="backText" />
            </Field>
            <Field label="Front image or sound" hint="Optional. JPEG, PNG, GIF, WebP, MP3, WAV, OGG, or MP4 files are welcome.">
              <input className={inputClass} type="file" name="frontFile" accept="image/*,audio/*" />
            </Field>
            <Field label="Back image or sound" hint="Optional. The same file kinds may accompany the answer.">
              <input className={inputClass} type="file" name="backFile" accept="image/*,audio/*" />
            </Field>
            <Field label="Card set" hint="Leave this as no set if the card stands alone.">
              <select className={inputClass} name="cardSetId" defaultValue="">
                <option value="">No set</option>
                {loaderData.sets.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Card curriculum" hint="Link this card to a whole curriculum if it teaches that course.">
              <select className={inputClass} name="curriculumId" defaultValue="">
                <option value="">No curriculum</option>
                {loaderData.curricula.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Card outcome" hint="Link this card to a curriculum part if it teaches one.">
              <select className={inputClass} name="outcomeId" defaultValue="">
                <option value="">No outcome</option>
                {loaderData.outcomes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.curriculumName}: {item.code} {item.title}
                  </option>
                ))}
              </select>
            </Field>
            <button className={buttonClass} type="submit">
              Add Card
            </button>
          </Form>
        ) : null}
      </section>
        {loaderData.canEdit ? (
          <Panel>
          <div className="space-y-8">
            <Form method="post">
              <input type="hidden" name="intent" value="add-set" />
              <h2 className="mb-2 text-xl font-black">Add a card set</h2>
              <p className="mb-3">
                A set groups related cards. You may later link the whole set to a
                curriculum outcome.
              </p>
              <Field label="Name of the new card set" hint="Choose a name you will recognize when linking outcomes.">
                <input className={inputClass} name="title" />
              </Field>
              <button className={buttonClass} type="submit">
                Add this set
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-set-curriculum" />
              <h2 className="mb-2 text-xl font-black">Link a card set to a curriculum</h2>
              <p className="mb-3">
                This records that the set aims at a whole curriculum stored in
                the database.
              </p>
              <Field label="Card set to link to a curriculum">
                <select className={inputClass} name="cardSetId">
                  {loaderData.sets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Curriculum for that set">
                <select className={inputClass} name="curriculumId">
                  {loaderData.curricula.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link this set to a curriculum
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-set" />
              <h2 className="mb-2 text-xl font-black">Link a card set to an outcome</h2>
              <p className="mb-3">
                This records that every card in the set helps with that part of
                the curriculum.
              </p>
              <Field label="Card set to link">
                <select className={inputClass} name="cardSetId">
                  {loaderData.sets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.title}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Outcome for that set">
                <select className={inputClass} name="outcomeId">
                  {loaderData.outcomes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.curriculumName}: {item.code} {item.title}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link this set
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-stack-curriculum" />
              <h2 className="mb-2 text-xl font-black">Link this whole stack to a curriculum</h2>
              <p className="mb-3">
                Use this when the stack aims at a whole curriculum stored in the
                database. The stack page will then list that curriculum among its
                targets.
              </p>
              <Field label="Curriculum for this stack">
                <select className={inputClass} name="curriculumId">
                  {loaderData.curricula.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link this stack to a curriculum
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-stack" />
              <h2 className="mb-2 text-xl font-black">Link this whole stack to an outcome</h2>
              <p className="mb-3">
                Use this when the stack as a whole aims at a curriculum part. The
                stack page will then list that outcome among its targets.
              </p>
              <Field label="Outcome for this stack">
                <select className={inputClass} name="outcomeId">
                  {loaderData.outcomes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.curriculumName}: {item.code} {item.title}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link this stack
              </button>
            </Form>
          </div>
          </Panel>
        ) : null}
    </Shell>
  );
}
