import { Form, Link, redirect } from "react-router";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getAuth } from "~/lib/auth.server";
import { getSessionUser } from "~/lib/session.server";
import type { Route } from "./+types/login";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request);
  if (user) throw redirect("/home");
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const auth = await getAuth();
  try {
    const response = await auth.api.signInEmail({
      body: { email, password },
      asResponse: true,
    });
    if (!response.ok) {
      return {
        error:
          "That email and password did not match. Check both and try again, or create an account.",
      };
    }
    return redirect("/home", { headers: response.headers });
  } catch {
    return {
      error:
        "Login failed. Check your email and password, then try again.",
    };
  }
}

export default function Login({ actionData }: Route.ComponentProps) {
  return (
    <Shell title="Log in">
      <Panel>
        <Form method="post">
          <Field label="Email">
            <input className={inputClass} type="email" name="email" required />
          </Field>
          <Field label="Password">
            <input className={inputClass} type="password" name="password" required />
          </Field>
          {actionData?.error ? (
            <p className="mb-4 font-semibold text-rose-700" role="alert">
              {actionData.error}
            </p>
          ) : null}
          <button className={buttonClass} type="submit">
            Log in
          </button>
        </Form>
        <p className="mt-4">
          Need an account? <Link to="/signup">Sign up</Link>
        </p>
      </Panel>
    </Shell>
  );
}
