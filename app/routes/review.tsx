import { useState } from "react";
import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Panel, Shell, buttonClass, checkboxClass, studyCardClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { cardMedia } from "~/db/schema";
import { requireUser } from "~/lib/session.server";
import { formatStudyProgress } from "~/lib/study-progress";
import { nextStudyCard, recordReview } from "~/lib/study.server";
import type { Route } from "./+types/review";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const next = await nextStudyCard(user.id, user.role);
  if (next.kind !== "card" || !next.card) {
    return { user, next, media: [] };
  }
  const db = await getDb();
  const media = await db
    .select()
    .from(cardMedia)
    .where(eq(cardMedia.cardId, next.card.id));
  return { user, next, media };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  const form = await request.formData();
  const cardId = String(form.get("cardId") ?? "");
  const result = String(form.get("result") ?? "") === "yes";
  await recordReview({ userId: user.id, cardId, result });
  throw redirect("/review");
}

export default function Review({ loaderData }: Route.ComponentProps) {
  const { next, media } = loaderData;
  const progress =
    next.kind === "card" || next.kind === "done"
      ? formatStudyProgress(next.done, next.ready)
      : null;
  return (
    <Shell
      title={
        next.kind === "done"
          ? "All done!"
          : "Review, one careful card at a time"
      }
      user={loaderData.user}
    >
      <Panel>
        {progress ? (
          <p
            className="mb-4 text-center text-2xl font-black text-sky-800"
            aria-live="polite"
          >
            {progress}
          </p>
        ) : null}
        {next.kind === "no-intention" ? (
          <p>
            Please choose at least one stack to study.{" "}
            <Link to="/study">Return to study setup</Link>.
          </p>
        ) : null}
        {next.kind === "done" ? (
          <p className="text-center">
            You have finished the cards available for today. You may return
            tomorrow, or <Link to="/study">choose what to study</Link>.
          </p>
        ) : null}
        {next.kind === "card" && next.card ? (
          <>
            <p className="mb-4">
              Read the front with care. When you are ready, show the back, then
              say whether you knew the answer. A Yes strengthens the card; a No
              brings it back sooner. You may keep the card closed after you have
              seen the back.
            </p>
            <ReviewCard
              key={`${next.card.id}-${next.card.results.length}`}
              card={next.card}
              media={media}
            />
          </>
        ) : null}
      </Panel>
    </Shell>
  );
}

function ReviewCard({
  card,
  media,
}: {
  card: { id: string; frontText: string; backText: string };
  media: Array<{ id: string; side: string; kind: string }>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [keepClosed, setKeepClosed] = useState(false);
  const frontMedia = media.filter((item) => item.side === "front");
  const backMedia = media.filter((item) => item.side === "back");
  const closed = keepClosed || !revealed;

  function openCard() {
    if (keepClosed) return;
    setRevealed(true);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <label className="flex items-center gap-2 font-semibold">
        <input
          className={checkboxClass}
          type="checkbox"
          checked={keepClosed}
          onChange={(event) => {
            const nextKeepClosed = event.target.checked;
            setKeepClosed(nextKeepClosed);
            if (nextKeepClosed) {
              setRevealed(false);
            }
          }}
        />
        Keep closed
      </label>
      <div
        className={`${studyCardClass} min-h-56 ${closed && !keepClosed ? "cursor-pointer transition duration-150 hover:border-fuchsia-400 hover:bg-amber-50" : ""}`}
        onClick={closed ? openCard : undefined}
        onKeyDown={(event) => {
          if (!closed) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openCard();
          }
        }}
        role={closed && !keepClosed ? "button" : undefined}
        tabIndex={closed && !keepClosed ? 0 : undefined}
        aria-expanded={!closed}
        aria-controls="card-back"
        aria-label={
          closed && !keepClosed ? "Show the back of this card" : undefined
        }
      >
        <CardSide title="Front" text={card.frontText} media={frontMedia} />
        {closed ? (
          <p className="mt-6 text-center text-sm font-semibold text-slate-500">
            {keepClosed
              ? "This card is kept closed. Uncheck Keep closed when you are ready to see the back."
              : "Click the card when you are ready to see the back."}
          </p>
        ) : null}
      </div>
      {closed ? null : (
        <div id="card-back" className={`${studyCardClass} bg-sky-50`}>
          <CardSide title="Back" text={card.backText} media={backMedia} />
          <Form method="post" className="mt-6 flex flex-wrap justify-center gap-3">
            <input type="hidden" name="cardId" value={card.id} />
            <button className={buttonClass} name="result" value="yes" type="submit">
              Yes, I knew it
            </button>
            <button
              className="rounded-full bg-rose-300 px-4 py-2 font-bold"
              name="result"
              value="no"
              type="submit"
            >
              No, I need more practice
            </button>
          </Form>
        </div>
      )}
    </div>
  );
}

function CardSide({
  title,
  text,
  media,
}: {
  title: string;
  text: string;
  media: Array<{ id: string; kind: string }>;
}) {
  return (
    <div>
      <h2 className="text-xl font-black">{title}</h2>
      <p className="mt-2 text-lg">{text}</p>
      {media.map((item) =>
        item.kind === "image" ? (
          <img
            key={item.id}
            className="mt-3 max-h-64 rounded-2xl"
            src={`/media/${item.id}`}
            alt={`${title} image`}
          />
        ) : (
          <audio
            key={item.id}
            className="mt-3 w-full"
            controls
            src={`/media/${item.id}`}
            onClick={(event) => event.stopPropagation()}
          >
            Your browser cannot play this sound. Please open the card editor and replace the file.
          </audio>
        ),
      )}
    </div>
  );
}
