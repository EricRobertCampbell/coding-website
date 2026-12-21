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
          "That email and password did not match. Please check both, then try again, or create an account if you are new here.",
      };
    }
    return redirect("/home", { headers: response.headers });
  } catch {
    return {
      error:
        "Sign-in could not be completed. Please check your email and password, then try again.",
    };
  }
}

export default function Login({ actionData }: Route.ComponentProps) {
  return (
    <Shell title="Welcome back">
      <Panel>
        <p className="mb-4">
          Sign in with the email and password of your Bright Cards account.
          After you arrive, you will see your current estimates of success and
          may choose the stacks you wish to study with the most intention.
        </p>
        <Form method="post">
          <Field
            label="Email address"
            hint="Use the same address you gave when you created the account."
          >
            <input className={inputClass} type="email" name="email" required />
          </Field>
          <Field
            label="Password"
            hint="Your password is private. Enter it carefully, then continue."
          >
            <input className={inputClass} type="password" name="password" required />
          </Field>
          {actionData?.error ? (
            <p className="mb-4 font-semibold text-rose-700" role="alert">
              {actionData.error}
            </p>
          ) : null}
          <button className={buttonClass} type="submit">
            Sign in and continue
          </button>
        </Form>
        <p className="mt-4">
          Have you yet to join us? <Link to="/signup">Create an account</Link>
        </p>
      </Panel>
    </Shell>
  );
}
