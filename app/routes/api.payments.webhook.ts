import { verifyWebhookSignature } from "~/lib/helcim";
import type { Route } from "./+types/api.payments.webhook";

export async function action({ request }: Route.ActionArgs) {
  const rawBody = await request.text();
  const verifierToken = process.env.HELCIM_WEBHOOK_VERIFIER ?? "";
  const ok = verifyWebhookSignature({
    webhookId: request.headers.get("webhook-id") ?? "",
    timestamp: request.headers.get("webhook-timestamp") ?? "",
    rawBody,
    signatureHeader: request.headers.get("webhook-signature") ?? "",
    verifierToken,
  });
  if (!ok) {
    return new Response(
      "The webhook signature did not match. Please check the verifier token and send the event again.",
      { status: 401 },
    );
  }
  return new Response("ok");
}
