import { Form, Link, redirect } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, checkboxClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { profile, user } from "~/db/schema";
import { getAuth } from "~/lib/auth.server";
import { getSessionUser } from "~/lib/session.server";
import type { Route } from "./+types/signup";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await getSessionUser(request);
  if (user) throw redirect("/home");
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const isMinor = form.get("isMinor") === "on";
  if (password.length < 8) {
    return {
      error:
        "Please choose a password of at least 8 characters, then try again.",
    };
  }
  const auth = await getAuth();
  try {
    const response = await auth.api.signUpEmail({
      body: { name, email, password },
      asResponse: true,
    });
    if (!response.ok) {
      return {
        error:
          "That account could not be created. Please try a different email, or sign in if you already have an account.",
      };
    }
    const db = await getDb();
    const [created] = await db
      .select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);
    if (created) {
      await db
        .update(profile)
        .set({ isMinor, displayName: name })
        .where(eq(profile.userId, created.id));
    }
    return redirect("/home", { headers: response.headers });
  } catch {
    return {
      error:
        "Registration could not be completed. Please check the form and try again, or sign in if you already have an account.",
    };
  }
}

export default function Signup({ actionData }: Route.ComponentProps) {
  return (
    <Shell title="Create your Bright Cards account">
      <Panel>
        <p className="mb-4">
          A new account lets you study, keep stacks, and join a class by
          invitation. If you are under 18, please say so: in public comparison,
          a younger learner appears only under anonymized initials, never under
          an email address.
        </p>
        <Form method="post">
          <Field
            label="Your name"
            hint="This is the name you will see on your own account. Public comparison still lists learners by email, except for a minor."
          >
            <input className={inputClass} name="name" required />
          </Field>
          <Field
            label="Email address"
            hint="Comparison lists use this email, so choose the address you wish others to recognize."
          >
            <input className={inputClass} type="email" name="email" required />
          </Field>
          <Field
            label="Password"
            hint="Please use at least 8 characters, and keep this password to yourself."
          >
            <input className={inputClass} type="password" name="password" required minLength={8} />
          </Field>
          <label className="mb-4 flex items-center gap-2 font-semibold">
            <input className={checkboxClass} type="checkbox" name="isMinor" />
            I am under 18
          </label>
          {actionData?.error ? (
            <p className="mb-4 font-semibold text-rose-700" role="alert">
              {actionData.error}
            </p>
          ) : null}
          <button className={buttonClass} type="submit">
            Create the account and begin
          </button>
        </Form>
        <p className="mt-4">
          Already a member? <Link to="/login">Sign in</Link>
        </p>
      </Panel>
    </Shell>
  );
}
