import { Form, redirect } from "react-router";
import { and, asc, eq, inArray } from "drizzle-orm";
import { unlink } from "node:fs/promises";
import { CardMarkup } from "~/components/card-markup";
import { MarkdownSideField } from "~/components/markdown-side-field";
import {
  Field,
  Shell,
  buttonClass,
  inputClass,
  knowledgeCardClass,
  pairedFieldClass,
  stackCardClass,
} from "~/components/shell";
import { getDb } from "~/db/client";
import { card, cardMedia, stack } from "~/db/schema";
import { canEditStack } from "~/lib/access";
import { createId } from "~/lib/ids";
import { embedImagesInMarkdown } from "~/lib/card-markup";
import { requireUser } from "~/lib/session.server";
import {
  saveStackStudyOptions,
  stackStudyOptions,
  userCanStudyStack,
} from "~/lib/study.server";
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
  const cards = await db
    .select()
    .from(card)
    .where(eq(card.stackId, current.id))
    .orderBy(asc(card.position), asc(card.createdAt));
  const media =
    cards.length === 0
      ? []
      : await db
          .select()
          .from(cardMedia)
          .where(
            inArray(
              cardMedia.cardId,
              cards.map((item) => item.id),
            ),
          );
  return {
    user,
    stack: current,
    cards,
    media,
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
  if (!current || !(await userCanStudyStack(user.id, user.role, current))) {
    throw new Response(
      "That stack is private. Please ask the owner to share it, or open a public stack instead.",
      { status: 403 },
    );
  }
  if (intent !== "add-card" && !canEdit) {
    throw new Response(
      "Only the stack owner or an administrator may edit this stack. Please open a stack you own, or ask an administrator for help.",
      { status: 403 },
    );
  }
  try {
    if (intent === "add-card") {
      const frontText = String(form.get("frontText") ?? "");
      const backText = String(form.get("backText") ?? "");
      const frontFiles = imageFiles(form.getAll("frontFile"));
      const backFiles = imageFiles(form.getAll("backFile"));
      if (
        !frontText.trim() &&
        !backText.trim() &&
        frontFiles.length === 0 &&
        backFiles.length === 0
      ) {
        return {
          error:
            "Please enter the front or the back, or add an image, then add the card again.",
        };
      }
      const existing = await db
        .select({ position: card.position })
        .from(card)
        .where(eq(card.stackId, current.id));
      const positions = existing.map((row) => row.position);
      const position =
        positions.length === 0 ? 0 : Math.max(...positions) + 1;
      const cardId = createId();
      const storedFront = embedImagesInMarkdown(
        frontText,
        "front",
        await Promise.all(frontFiles.map((file) => imageDataUrl(file))),
      );
      const storedBack = embedImagesInMarkdown(
        backText,
        "back",
        await Promise.all(backFiles.map((file) => imageDataUrl(file))),
      );
      await db.insert(card).values({
        id: cardId,
        stackId: current.id,
        frontText: storedFront,
        backText: storedBack,
        position,
      });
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
          : "The card could not be saved. Please try again.",
    };
  }
  throw redirect(`/stacks/${current.id}`);
}

function wholeNumber(value: FormDataEntryValue | null, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.floor(parsed));
}

function imageFiles(values: FormDataEntryValue[]) {
  return values.filter(
    (value): value is File => value instanceof File && value.size > 0,
  );
}

async function imageDataUrl(file: File) {
  if (!/^image\/(?:jpeg|png|gif|webp)$/.test(file.type)) {
    throw new Error(
      "Please use a JPEG, PNG, GIF, or WebP image, then add the card again.",
    );
  }
  if (file.size > 2_000_000) {
    throw new Error(
      "Please use an image smaller than 2 MB, then add the card again.",
    );
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${bytes.toString("base64")}`;
}

export default function StackPage({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title={loaderData.stack.title} user={loaderData.user}>
      <section className={`${stackCardClass} mb-6`}>
        {actionData?.error ? (
          <p className="mb-4 font-semibold text-rose-700" role="alert">
            {actionData.error}
          </p>
        ) : null}
        <h2 className="mb-3 text-xl font-black">Cards in this stack</h2>
        {loaderData.cards.length === 0 ? (
          <p className="mb-4">No cards have been added yet.</p>
        ) : (
          <ol className="mb-4 grid gap-2">
            {loaderData.cards.map((item) => (
              <li
                key={item.id}
                className={`${knowledgeCardClass} grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2`}
              >
                <div className="min-w-0">
                  <CardMarkup
                    className="break-words font-semibold"
                    text={item.frontText}
                    empty="(no front text yet)"
                  />
                  <CardMedia
                    media={loaderData.media.filter(
                      (row) =>
                        row.cardId === item.id &&
                        row.side === "front" &&
                        !item.frontText.includes(`/media/${row.id}`),
                    )}
                    title="Front"
                  />
                  <CardMarkup
                    className="break-words text-slate-600"
                    text={item.backText}
                    empty="(no back text yet)"
                  />
                  <CardMedia
                    media={loaderData.media.filter(
                      (row) =>
                        row.cardId === item.id &&
                        row.side === "back" &&
                        !item.backText.includes(`/media/${row.id}`),
                    )}
                    title="Back"
                  />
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
            ))}
          </ol>
        )}
        <Form method="post" encType="multipart/form-data">
          <input type="hidden" name="intent" value="add-card" />
          <h2 className="mb-2 text-xl font-black" id="add-card">
            Add a card
          </h2>
          <p className="mb-3 text-sm">
            Write the front and back, then add the card to the end of this stack.
          </p>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <MarkdownSideField
              side="front"
              label="Front"
              hint="The prompt shown first."
            />
            <MarkdownSideField
              side="back"
              label="Back"
              hint="The answer shown after the front."
            />
          </div>
          <button className={buttonClass} type="submit">
            Add
          </button>
        </Form>
      </section>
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
    </Shell>
  );
}

function CardMedia({
  media,
  title,
}: {
  media: Array<{ id: string; kind: string }>;
  title: string;
}) {
  if (media.length === 0) return null;
  return (
    <div>
      {media.map((item) =>
        item.kind === "image" ? (
          <img
            key={item.id}
            className="mt-2 max-h-32 rounded-xl"
            src={`/media/${item.id}`}
            alt={`${title} image`}
          />
        ) : (
          <audio
            key={item.id}
            className="mt-2 w-full"
            controls
            src={`/media/${item.id}`}
          >
            Your browser cannot play this sound.
          </audio>
        ),
      )}
    </div>
  );
}
