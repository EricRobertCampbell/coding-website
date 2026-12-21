import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  albertaGst,
  taxInclusiveAmount,
  verifyHelcimPayHash,
  verifyWebhookSignature,
} from "./helcim";

describe("GST", () => {
  it("adds 5% Alberta GST and charges the tax-inclusive CAD amount", () => {
    expect(albertaGst(20)).toBe(1);
    expect(taxInclusiveAmount(20)).toBe(21);
  });
});

describe("verifyHelcimPayHash", () => {
  it("accepts sha256 of the JSON data plus the secret token", async () => {
    const data = { transactionId: "123", status: "APPROVED" };
    const secretToken = "secret";
    const hash = await sha256Hex(JSON.stringify(data) + secretToken);
    expect(verifyHelcimPayHash({ data, hash, secretToken })).toBe(true);
    expect(
      verifyHelcimPayHash({ data, hash: "nope", secretToken }),
    ).toBe(false);
  });
});

describe("verifyWebhookSignature", () => {
  it("accepts a matching HMAC and rejects a bad signature", () => {
    const verifierToken = Buffer.from("webhook-secret").toString("base64");
    const rawBody = '{"id":"1","type":"cardTransaction"}';
    const webhookId = "msg_1";
    const timestamp = "1710000000";
    const key = Buffer.from(verifierToken, "base64");
    const signature = createHmac("sha256", key)
      .update(`${webhookId}.${timestamp}.${rawBody}`)
      .digest("base64");

    expect(
      verifyWebhookSignature({
        webhookId,
        timestamp,
        rawBody,
        signatureHeader: `v1,${signature}`,
        verifierToken,
      }),
    ).toBe(true);
    expect(
      verifyWebhookSignature({
        webhookId,
        timestamp,
        rawBody,
        signatureHeader: "v1,bad",
        verifierToken,
      }),
    ).toBe(false);
  });
});

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
