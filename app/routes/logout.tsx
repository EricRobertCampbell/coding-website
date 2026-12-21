import { redirect } from "react-router";
import { getAuth } from "~/lib/auth.server";
import type { Route } from "./+types/logout";

export async function action({ request }: Route.ActionArgs) {
  const auth = await getAuth();
  const response = await auth.api.signOut({
    headers: request.headers,
    asResponse: true,
  });
  return redirect("/", { headers: response.headers });
}

export async function loader() {
  throw redirect("/");
}
