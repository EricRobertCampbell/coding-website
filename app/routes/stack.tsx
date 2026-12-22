import { useState } from "react";
import { Form, Link, redirect } from "react-router";
import { and, eq } from "drizzle-orm";
import { unlink } from "node:fs/promises";
import {
  Field,
  Shell,
  buttonClass,
  checkboxClass,
  choiceClass,
  choiceRowClass,
  inputClass,
  knowledgeCardClass,
  pairedFieldClass,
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
import {
  cardsByLikelihood,
  saveStackStudyOptions,
  stackStudyOptions,
  userCanStudyStack,
} from "~/lib/study.server";
import { leastLikelyFirst } from "~/lib/stack-estimate";
import {
  applyCardCopy,
  parseCopyPlace,
  parseCopySide,
  type CopyPlace,
  type CopySide,
} from "~/lib/text-copy";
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
    listed: outcomes.filter((item) => listed.includes(item.id)),
    listedCurricula: curricula.filter((item) => listedCurriculumIds.includes(item.id)),
    canEdit: canEditStack({
      ownerId: current.ownerId,
      userId: user.id,
      role: user.role,
    }),
    options: await stackStudyOptions(user.id, current.id),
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
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  const canEdit = Boolean(
    current &&
      canEditStack({ ownerId: current.ownerId, userId: user.id, role: user.role }),
  );
  if (intent === "save-options") {
    if (!current || !(await userCanStudyStack(user.id, user.role, current))) {
      throw new Response(
        "That stack is private. Please ask the owner to share it, or open a public stack instead.",
        { status: 403 },
      );
    }
    if (canEdit) {
      const title = String(form.get("title") ?? "").trim();
      if (!title) {
        return { error: "Please give the deck a title, then save the options again." };
      }
      const visibility = String(form.get("visibility") ?? "private");
      await db
        .update(stack)
        .set({
          title,
          visibility: visibility === "public" ? "public" : "private",
        })
        .where(eq(stack.id, current.id));
    }
    await saveStackStudyOptions(user.id, current.id, {
      newCap: wholeNumber(form.get("newCap"), 20),
      olderCap: wholeNumber(form.get("olderCap"), 400),
    });
    throw redirect(`/stacks/${current.id}`);
  }
  if (!current || !canEdit) {
    throw new Response(
      "Only the stack owner or an administrator may edit this stack. Please open a stack you own, or ask an administrator for help.",
      { status: 403 },
    );
  }
  try {
    if (intent === "add-card") {
      const cardId = createId();
      const copied = applyCardCopy({
        frontText: String(form.get("frontText") ?? ""),
        backText: String(form.get("backText") ?? ""),
        copyText: String(form.get("copyText") ?? ""),
        copyPlace: parseCopyPlace(String(form.get("copyPlace") ?? "front")),
        copySide: parseCopySide(String(form.get("copySide") ?? "front")),
      });
      await db.insert(card).values({
        id: cardId,
        stackId: current.id,
        frontText: copied.frontText,
        backText: copied.backText,
      });
      await attachMedia(cardId, "front", form.get("frontFile"));
      await attachMedia(cardId, "back", form.get("backFile"));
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

function wholeNumber(value: FormDataEntryValue | null, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.floor(parsed));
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
  const [copyText, setCopyText] = useState("");
  const [copyPlace, setCopyPlace] = useState<CopyPlace>("front");
  const [copySide, setCopySide] = useState<CopySide>("front");

  return (
    <Shell title={loaderData.stack.title} user={loaderData.user}>
      <section className={`${stackCardClass} mb-6`}>
        <h2 className="mb-3 text-xl font-black">Options</h2>
        <Form method="post">
          <input type="hidden" name="intent" value="save-options" />
          {loaderData.canEdit ? (
            <>
              <Field
                label="Title"
                hint="The name shown wherever this deck appears."
              >
                <input
                  className={inputClass}
                  name="title"
                  required
                  defaultValue={loaderData.stack.title}
                />
              </Field>
              <Field
                label="Visibility"
                hint="Private decks stay with the owner. Public decks are open to other learners."
              >
                <select
                  className={inputClass}
                  name="visibility"
                  defaultValue={loaderData.stack.visibility}
                >
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </Field>
            </>
          ) : null}
          <Field
            label="New cards"
            hint="How many new cards from this deck may appear in one day."
          >
            <input
              className={inputClass}
              type="number"
              min={0}
              name="newCap"
              defaultValue={loaderData.options.newCap}
            />
          </Field>
          <Field
            label="Older cards"
            hint="How many cards you have already seen from this deck may return in one day."
          >
            <input
              className={inputClass}
              type="number"
              min={0}
              name="olderCap"
              defaultValue={loaderData.options.olderCap}
            />
          </Field>
          <button className={buttonClass} type="submit">
            Save options
          </button>
        </Form>
      </section>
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
          This stack is {loaderData.stack.visibility}. The curricula listed here
          are:{" "}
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
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black">Cards in this stack</h2>
          {loaderData.canEdit ? (
            <a className={buttonClass} href="#add-card">
              Add another card
            </a>
          ) : null}
        </div>
        <ul className="mb-4 grid items-stretch gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {loaderData.cards.length === 0 ? (
            <li>No cards have been added yet.</li>
          ) : (
            loaderData.cards.map((item) => (
              <li
                key={item.id}
                className={`${knowledgeCardClass} grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2`}
              >
                <div className="min-w-0">
                  <p className="break-words font-semibold">
                    {item.frontText || "(no front text yet)"}
                  </p>
                  <p className="break-words text-slate-600">
                    {item.backText || "(no back text yet)"}
                  </p>
                </div>
                {loaderData.canEdit ? (
                  <Form method="post" className="justify-self-end">
                    <input type="hidden" name="intent" value="remove-card" />
                    <input type="hidden" name="cardId" value={item.id} />
                    <button
                      className="text-xs font-bold text-rose-700 underline decoration-rose-300 underline-offset-2 hover:text-rose-800 focus-visible:ring-4 focus-visible:ring-amber-300"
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
          <AddCardForm
            key={loaderData.cards.map((item) => item.id).join("|") || "empty"}
            copyText={copyText}
            copyPlace={copyPlace}
            copySide={copySide}
            onCopyTextChange={setCopyText}
            onCopyPlaceChange={setCopyPlace}
            onCopySideChange={setCopySide}
          />
        ) : null}
      </section>
    </Shell>
  );
}

function AddCardForm({
  copyText,
  copyPlace,
  copySide,
  onCopyTextChange,
  onCopyPlaceChange,
  onCopySideChange,
}: {
  copyText: string;
  copyPlace: CopyPlace;
  copySide: CopySide;
  onCopyTextChange: (value: string) => void;
  onCopyPlaceChange: (value: CopyPlace) => void;
  onCopySideChange: (value: CopySide) => void;
}) {
  return (
    <Form method="post" encType="multipart/form-data">
      <input type="hidden" name="intent" value="add-card" />
        <h2 className="mb-2 text-xl font-black" id="add-card">
          Add another card
        </h2>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field
          className={pairedFieldClass}
          label="Front text"
          hint="This is the question or prompt the learner will see first."
        >
          <textarea className={inputClass} name="frontText" />
        </Field>
        <Field
          className={pairedFieldClass}
          label="Back text"
          hint="This is the answer, revealed after the learner has considered the front."
        >
          <textarea className={inputClass} name="backText" />
        </Field>
      </div>
      <fieldset className="field mb-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-3">
        <legend className="px-1 text-sm font-semibold text-slate-700">
          Add a copy
        </legend>
        <p className="mb-2 px-2 text-sm font-medium text-slate-600">
          Optional. Add the same extra text to the front or the back of the
          card text. This stays in place after you add a card, so the next card
          can use it too.
        </p>
        <Field
          label="Copy text"
          hint="Include any spaces or punctuation you want beside the card text."
        >
          <input
            className={inputClass}
            name="copyText"
            value={copyText}
            onChange={(event) => onCopyTextChange(event.target.value)}
          />
        </Field>
        <div className="grid items-start gap-x-3 sm:grid-cols-2">
          <fieldset className="mb-2 px-2">
            <legend className="mb-2 text-sm font-semibold text-slate-700">
              Place the copy
            </legend>
            <div className={choiceRowClass}>
              <label className={choiceClass}>
                <input
                  className={checkboxClass}
                  type="radio"
                  name="copyPlace"
                  value="front"
                  checked={copyPlace === "front"}
                  onChange={() => onCopyPlaceChange("front")}
                />
                Front of the text
              </label>
              <label className={choiceClass}>
                <input
                  className={checkboxClass}
                  type="radio"
                  name="copyPlace"
                  value="back"
                  checked={copyPlace === "back"}
                  onChange={() => onCopyPlaceChange("back")}
                />
                Back of the text
              </label>
            </div>
          </fieldset>
          <fieldset className="mb-2 px-2">
            <legend className="mb-2 text-sm font-semibold text-slate-700">
              Add the copy to
            </legend>
            <div className={choiceRowClass}>
              <label className={choiceClass}>
                <input
                  className={checkboxClass}
                  type="radio"
                  name="copySide"
                  value="front"
                  checked={copySide === "front"}
                  onChange={() => onCopySideChange("front")}
                />
                Front text
              </label>
              <label className={choiceClass}>
                <input
                  className={checkboxClass}
                  type="radio"
                  name="copySide"
                  value="back"
                  checked={copySide === "back"}
                  onChange={() => onCopySideChange("back")}
                />
                Back text
              </label>
              <label className={choiceClass}>
                <input
                  className={checkboxClass}
                  type="radio"
                  name="copySide"
                  value="both"
                  checked={copySide === "both"}
                  onChange={() => onCopySideChange("both")}
                />
                Both sides
              </label>
            </div>
          </fieldset>
        </div>
      </fieldset>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field
          className={pairedFieldClass}
          label="Front image or sound"
          hint="Optional. JPEG, PNG, GIF, WebP, MP3, WAV, OGG, or MP4 files are welcome."
        >
          <input
            className={inputClass}
            type="file"
            name="frontFile"
            accept="image/*,audio/*"
          />
        </Field>
        <Field
          className={pairedFieldClass}
          label="Back image or sound"
          hint="Optional. The same file kinds may accompany the answer."
        >
          <input
            className={inputClass}
            type="file"
            name="backFile"
            accept="image/*,audio/*"
          />
        </Field>
      </div>
      <button className={buttonClass} type="submit">
        Add another card
      </button>
    </Form>
  );
}
