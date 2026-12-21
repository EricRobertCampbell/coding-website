import { Link } from "react-router";
import { Shell, Panel, buttonClass } from "~/components/shell";
import { getSessionUser } from "~/lib/session.server";
import type { Route } from "./+types/home";

export function meta() {
  return [{ title: "Bright Cards" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  return { user: await getSessionUser(request) };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <Shell title="Learn a little, and learn it well, every day" user={loaderData.user}>
      <Panel>
        <p className="mb-4 text-lg">
          Welcome to Bright Cards, a cheerful library for knowledge cards. You
          will see a question, consider the answer, and say whether you knew it.
          Cards that need more practice return more often, so your attention
          stays with the ideas that are still becoming clear.
        </p>
        <p className="mb-4">
          You may create an account yourself, or join a class from an invitation
          a teacher has prepared. Either path opens the same study room, with
          stacks you may keep private or share with others.
        </p>
        <div className="flex flex-wrap gap-3">
          {loaderData.user ? (
            <Link className={buttonClass} to="/home">
              See your progress
            </Link>
          ) : (
            <>
              <Link className={buttonClass} to="/signup">
                Create an account
              </Link>
              <Link className="rounded-full bg-sky-200 px-4 py-2 font-bold" to="/login">
                Sign in
              </Link>
            </>
          )}
        </div>
      </Panel>
    </Shell>
  );
}
