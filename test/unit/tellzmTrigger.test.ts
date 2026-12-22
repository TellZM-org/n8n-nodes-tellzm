import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("n8n-workflow", () => ({ NodeOperationError: class extends Error {} }));

import { TellzmTrigger } from "../../nodes/TellzmTrigger/TellzmTrigger.node.js";

const SECRET = "the secret of this subscription";
const EVENT = { event: "task.created", data: { title: "Café" } };
const sign = (body: string, secret = SECRET) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

async function receive(options: { signature?: unknown; secret?: string; rawBody?: string; body?: object }) {
  const answer = { status: vi.fn(() => answer), json: vi.fn(() => answer) };
  const context = {
    getRequestObject: () => ({
      headers: { "x-axon-signature": options.signature },
      body: options.body ?? EVENT,
      rawBody: options.rawBody === undefined ? undefined : Buffer.from(options.rawBody),
    }),
    getResponseObject: () => answer,
    getWorkflowStaticData: () => ({ secret: options.secret }),
  };
  return { result: await new TellzmTrigger().webhook.call(context as never), answer };
}

describe("an event that arrives at the trigger", () => {
  it("starts the workflow when TellZM signed it", async () => {
    const rawBody = JSON.stringify(EVENT);
    const { result, answer } = await receive({ signature: sign(rawBody), secret: SECRET, rawBody });
    expect(result).toEqual({ workflowData: [[{ json: EVENT }]] });
    expect(answer.status).not.toHaveBeenCalled();
  });

  it("is checked by the bytes that were sent, not by how they are written again", async () => {
    const rawBody = JSON.stringify(EVENT, null, 2);
    expect((await receive({ signature: sign(rawBody), secret: SECRET, rawBody })).result.workflowData).toBeDefined();
  });

  it("is still accepted where n8n does not hand over the bytes", async () => {
    const signature = sign(JSON.stringify(EVENT));
    expect((await receive({ signature, secret: SECRET })).result.workflowData).toBeDefined();
  });

  const rawBody = JSON.stringify(EVENT);
  it.each([
    ["has no signature", { secret: SECRET }],
    ["has several signatures", { signature: [sign(rawBody)], secret: SECRET }],
    ["is signed with another secret", { signature: sign(rawBody, "guess"), secret: SECRET }],
    ["was changed after signing", { signature: sign(rawBody), secret: SECRET, rawBody: rawBody.replace("Café", "X") }],
    ["arrives when no secret is stored", { signature: sign(rawBody) }],
    ["is signed with an empty secret and none is stored", { signature: sign(rawBody, ""), secret: "" }],
  ])("is refused and starts nothing when it %s", async (_name, options) => {
    const { result, answer } = await receive({ rawBody, ...options });
    expect(result).toEqual({ noWebhookResponse: true });
    expect(answer.status).toHaveBeenCalledWith(401);
    expect(answer.json).toHaveBeenCalledOnce();
  });
});
