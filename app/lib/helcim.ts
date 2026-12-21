import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ALBERTA_GST_RATE = 0.05;

export function albertaGst(amountCad: number) {
  return roundMoney(amountCad * ALBERTA_GST_RATE);
}

export function taxInclusiveAmount(amountCad: number) {
  return roundMoney(amountCad + albertaGst(amountCad));
}

export function verifyHelcimPayHash({
  data,
  hash,
  secretToken,
}: {
  data: unknown;
  hash: string;
  secretToken: string;
}) {
  const expected = createHash("sha256")
    .update(JSON.stringify(data) + secretToken)
    .digest("hex");
  return safeEqual(expected, hash);
}

export function verifyWebhookSignature({
  webhookId,
  timestamp,
  rawBody,
  signatureHeader,
  verifierToken,
}: {
  webhookId: string;
  timestamp: string;
  rawBody: string;
  signatureHeader: string;
  verifierToken: string;
}) {
  const key = Buffer.from(verifierToken, "base64");
  const expected = createHmac("sha256", key)
    .update(`${webhookId}.${timestamp}.${rawBody}`)
    .digest("base64");
  return signatureHeader
    .split(" ")
    .map((part) => part.replace(/^v\d+,/, ""))
    .some((signature) => safeEqual(expected, signature));
}

export function paymentsConfigured() {
  return Boolean(
    process.env.HELCIM_API_TOKEN &&
      process.env.PAYMENT_AMOUNT_CAD &&
      Number(process.env.PAYMENT_AMOUNT_CAD) > 0,
  );
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}
