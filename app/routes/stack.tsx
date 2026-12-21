import { Form, redirect } from "react-router";
import { eq } from "drizzle-orm";
import {
  Field,
  Panel,
  Shell,
  buttonClass,
  inputClass,
  knowledgeCardClass,
  stackCardClass,
} from "~/components/shell";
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
import { leastLikelyFirst } from "~/lib/stack-estimate";
import { cardsByLikelihood, userCanStudyStack } from "~/lib/study.server";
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
      "That stack is private. Ask the owner to share it, or open a public stack instead.",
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
    listedCurricula: curricula.filter((item) =>
      listedCurriculumIds.includes(item.id),
    ),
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
      "Only the stack owner or an admin can edit this stack. Open a stack you own, or ask an admin for help.",
      { status: 403 },
    );
  }
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  try {
    if (intent === "add-set") {
      const title = String(form.get("title") ?? "").trim();
      if (!title) return { error: "Name the card set, then save it again." };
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
          : "The card could not be saved. Check the files and try again.",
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
          Visibility: {loaderData.stack.visibility}. Curricula are read from the
          database:{" "}
          {loaderData.listedCurricula.length === 0
            ? "none yet"
            : loaderData.listedCurricula.map((item) => item.name).join(", ")}
          . Outcomes are read from the database:{" "}
          {loaderData.listed.length === 0
            ? "none yet"
            : loaderData.listed
                .map(
                  (item) =>
                    `${item.curriculumName}, ${item.code} ${item.title}`,
                )
                .join(", ")}
        </p>
        {actionData?.error ? (
          <p className="mb-4 font-semibold text-rose-700" role="alert">
            {actionData.error}
          </p>
        ) : null}
        <h2 className="mb-2 text-xl font-black">Cards</h2>
        <ul className="mb-6 grid gap-3 sm:grid-cols-2">
          {loaderData.cards.map((item) => (
            <li key={item.id} className={knowledgeCardClass}>
              <span className="block font-semibold">
                {item.frontText || "(no front text)"}
              </span>
              <span className="mt-1 block text-slate-600">
                {item.backText || "(no back text)"}
              </span>
            </li>
          ))}
        </ul>
        {loaderData.canEdit ? (
          <Form method="post" encType="multipart/form-data">
            <input type="hidden" name="intent" value="add-card" />
            <h2 className="mb-2 text-xl font-black">Add Card</h2>
            <Field label="Front text">
              <textarea className={inputClass} name="frontText" />
            </Field>
            <Field label="Back text">
              <textarea className={inputClass} name="backText" />
            </Field>
            <Field label="Front image or sound">
              <input className={inputClass} type="file" name="frontFile" accept="image/*,audio/*" />
            </Field>
            <Field label="Back image or sound">
              <input className={inputClass} type="file" name="backFile" accept="image/*,audio/*" />
            </Field>
            <Field label="Card set">
              <select className={inputClass} name="cardSetId" defaultValue="">
                <option value="">No set</option>
                {loaderData.sets.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Card curriculum">
              <select className={inputClass} name="curriculumId" defaultValue="">
                <option value="">No curriculum</option>
                {loaderData.curricula.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Card outcome">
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
              <Field label="New card set">
                <input className={inputClass} name="title" />
              </Field>
              <button className={buttonClass} type="submit">
                Add set
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-set-curriculum" />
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
                Link set to curriculum
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-set" />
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
                Link set
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-stack-curriculum" />
              <Field label="Link this stack to a curriculum">
                <select className={inputClass} name="curriculumId">
                  {loaderData.curricula.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link stack to curriculum
              </button>
            </Form>
            <Form method="post">
              <input type="hidden" name="intent" value="link-stack" />
              <Field label="Link this stack to an outcome">
                <select className={inputClass} name="outcomeId">
                  {loaderData.outcomes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.curriculumName}: {item.code} {item.title}
                    </option>
                  ))}
                </select>
              </Field>
              <button className={buttonClass} type="submit">
                Link stack
              </button>
            </Form>
          </div>
          </Panel>
        ) : null}
    </Shell>
  );
}
