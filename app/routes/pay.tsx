import { Form } from "react-router";
import { eq } from "drizzle-orm";
import { Field, Panel, Shell, buttonClass, inputClass } from "~/components/shell";
import { getDb } from "~/db/client";
import { classMember, payment, paymentCoverage } from "~/db/schema";
import { albertaGst, paymentsConfigured, taxInclusiveAmount } from "~/lib/helcim";
import { createId } from "~/lib/ids";
import { coverageForPayment } from "~/lib/payments";
import { requireUser } from "~/lib/session.server";
import { stageEnabledFor } from "~/lib/stages.server";
import type { Route } from "./+types/pay";

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  if (!(await stageEnabledFor(user.id, "payments"))) {
    return {
      user,
      configured: false,
      amount: null,
      gst: null,
      total: null,
      stageOff: true,
    };
  }
  const amount = Number(process.env.PAYMENT_AMOUNT_CAD ?? "");
  return {
    user,
    configured: paymentsConfigured(),
    amount: Number.isFinite(amount) ? amount : null,
    gst: Number.isFinite(amount) ? albertaGst(amount) : null,
    total: Number.isFinite(amount) ? taxInclusiveAmount(amount) : null,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const user = await requireUser(request);
  if (!paymentsConfigured()) {
    return {
      error:
        "Payment is unavailable until a CAD price and Helcim credentials are set. You may keep studying without paying.",
    };
  }
  const form = await request.formData();
  const payerType = String(form.get("payerType") ?? "learner");
  const kind = String(form.get("kind") ?? "person") === "group" ? "group" : "person";
  const classId = String(form.get("classId") ?? "");
  const db = await getDb();
  let covered: string[] = [];
  if (kind === "person") {
    covered = coverageForPayment({ kind: "person", userId: user.id });
  } else {
    if (!classId) {
      return { error: "Please choose a class to pay for the whole group, then try again." };
    }
    const members = await db
      .select()
      .from(classMember)
      .where(eq(classMember.classId, classId));
    covered = coverageForPayment({
      kind: "group",
      memberIds: members.map((row) => row.userId),
    });
  }
  const amount = Number(process.env.PAYMENT_AMOUNT_CAD);
  const paymentId = createId();
  const initialize = await fetch("https://api.helcim.com/v2/helcim-pay/initialize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-token": process.env.HELCIM_API_TOKEN ?? "",
    },
    body: JSON.stringify({
      paymentType: "purchase",
      amount: taxInclusiveAmount(amount),
      currency: "CAD",
      customerRequest: {
        contactName: user.name,
        email: user.email,
      },
    }),
  });
  if (!initialize.ok) {
    return {
      error:
        "Helcim could not start checkout. Please check the API token and try again, or keep studying without paying.",
    };
  }
  const tokens = (await initialize.json()) as {
    checkoutToken: string;
    secretToken: string;
  };
  await db.insert(payment).values({
    id: paymentId,
    payerUserId: user.id,
    payerType,
    kind,
    classId: classId || null,
    amountCad: amount,
    gstCad: albertaGst(amount),
    status: "pending",
    checkoutToken: tokens.checkoutToken,
    secretToken: tokens.secretToken,
  });
  for (const userId of covered) {
    await db.insert(paymentCoverage).values({ paymentId, userId });
  }
  return { checkoutToken: tokens.checkoutToken, paymentId };
}

export default function Pay({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <Shell title="Payment, whenever you are ready" user={loaderData.user}>
      <Panel>
        {"stageOff" in loaderData && loaderData.stageOff ? (
          <p>
            Payments are turned off. Please turn the payments stage back on, then
            return to this page. Study itself does not require a payment.
          </p>
        ) : !loaderData.configured ? (
          <p>
            Payment is unavailable until a CAD price and Helcim credentials are
            set. You may keep studying without paying. A learner, a parent, a
            teacher, or a school may later pay for one person or for a whole
            group.
          </p>
        ) : (
          <>
            <p className="mb-4">
              The amount is ${loaderData.amount?.toFixed(2)} CAD, plus GST of $
              {loaderData.gst?.toFixed(2)}, for a total of $
              {loaderData.total?.toFixed(2)} CAD. Helcim, a Calgary processor,
              handles the charge. GST is shown here so the Canadian sale is
              complete and clear.
            </p>
            <Form method="post">
              <Field
                label="Who is paying"
                hint="A learner, parent, teacher, or school may pay. The payer need not be the person who studies."
              >
                <select className={inputClass} name="payerType" defaultValue="learner">
                  <option value="learner">Learner</option>
                  <option value="parent">Parent</option>
                  <option value="teacher">Teacher</option>
                  <option value="school">School</option>
                </select>
              </Field>
              <Field
                label="Pay for"
                hint="One payment may cover a single learner, or every member of a class."
              >
                <select className={inputClass} name="kind" defaultValue="person">
                  <option value="person">One person</option>
                  <option value="group">A whole group</option>
                </select>
              </Field>
              <Field
                label="Class id for a group payment"
                hint="This is needed only when paying for a whole group. Copy the class id from the class page."
              >
                <input className={inputClass} name="classId" />
              </Field>
              {actionData && "error" in actionData && actionData.error ? (
                <p role="alert">{actionData.error}</p>
              ) : null}
              <button className={buttonClass} type="submit">
                Begin checkout
              </button>
            </Form>
            {actionData && "checkoutToken" in actionData && actionData.checkoutToken ? (
              <p className="mt-4">
                A checkout token has been created. HelcimPay.js needs HTTPS, so
                please finish the hosted modal on the deployed site. Local study
                still works without that step.
              </p>
            ) : null}
          </>
        )}
      </Panel>
    </Shell>
  );
}
