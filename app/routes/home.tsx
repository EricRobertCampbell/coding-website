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
    <Shell title="Learn a little every day" user={loaderData.user}>
      <Panel>
        <p className="mb-4 text-lg">
          Bright Cards is a cheerful place to study knowledge cards. Flip a card,
          say whether you knew it, and the site brings weaker cards back more
          often. You can sign up directly or join from a class invite.
        </p>
        <div className="flex flex-wrap gap-3">
          {loaderData.user ? (
            <Link className={buttonClass} to="/home">
              Go to your stats
            </Link>
          ) : (
            <>
              <Link className={buttonClass} to="/signup">
                Create an account
              </Link>
              <Link className="rounded-full bg-sky-200 px-4 py-2 font-bold" to="/login">
                Log in
              </Link>
            </>
          )}
        </div>
      </Panel>
    </Shell>
  );
}
