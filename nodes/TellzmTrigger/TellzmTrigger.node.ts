import type {
  IHookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookFunctions,
  IWebhookResponseData,
  IDataObject,
} from "n8n-workflow";
import { NodeConnectionTypes, NodeOperationError } from "n8n-workflow";
import { KNOWN_TRIGGER_EVENT_TYPES } from "./eventTypes.js";
import { verifySignature } from "./helpers/signatureVerify.js";
import { tellzmRequest } from "../Tellzm/helpers/request.js";

export class TellzmTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: "TellZM Trigger",
    name: "tellzmTrigger",
    icon: { light: "file:tellzm.svg", dark: "file:tellzm.dark.svg" },
    group: ["trigger"],
    version: 1,
    subtitle: '={{$parameter["eventType"]}}',
    description: "Fire workflows on TellZM events (tasks, forms, processes, …).",
    defaults: { name: "Tellzm Trigger" },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: "tellzmOAuth2Api", required: true }],
    webhooks: [
      {
        name: "default",
        httpMethod: "POST",
        responseMode: "onReceived",
        path: "axon",
      },
    ],
    properties: [
      {
        displayName: "Event",
        name: "eventType",
        type: "options",
        default: "task.created",
        required: true,
        description: "Which TellZM event to subscribe to",
        options: KNOWN_TRIGGER_EVENT_TYPES.map((e) => ({ name: e, value: e })),
      },
      {
        displayName: "Filters (JSON)",
        name: "filtersJson",
        type: "json",
        default: "",
        description:
          'Optional filter tree. JSON with shape: { combinator: "AND" | "OR", conditions: [...] } or a single leaf { field, op, value }. Leave blank to deliver every event of this type. See https://tellzm.com/docs/n8n/filters for syntax + operator reference.',
      },
    ],
  };

  webhookMethods = {
    default: {
      async create(this: IHookFunctions): Promise<boolean> {
        const webhookUrl = this.getNodeWebhookUrl("default") as string;
        const eventType = this.getNodeParameter("eventType") as string;
        // Text a person typed, or the value of an expression.
        const given = this.getNodeParameter("filtersJson", "") as unknown;
        let filters: unknown = null;
        if (typeof given !== "string") filters = given;
        else if (given.trim()) {
          try {
            filters = JSON.parse(given);
          } catch {
            throw new NodeOperationError(this.getNode(), `Filters must be valid JSON. Got: ${given.trim().slice(0, 80)}`);
          }
        }

        const res = (await tellzmRequest.call(this, {
          method: "POST",
          path: "/webhook-subscriptions",
          body: { url: webhookUrl, eventType, filters },
        })) as { data?: { endpointId: string; secret: string } } | { endpointId: string; secret: string };

        const dto = "data" in res ? res.data! : (res as { endpointId: string; secret: string });

        const wd = this.getWorkflowStaticData("node");
        wd.endpointId = dto.endpointId;
        wd.secret = dto.secret;
        return true;
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const wd = this.getWorkflowStaticData("node");
        const endpointId = wd.endpointId as string | undefined;
        if (!endpointId) return true;

        try {
          await tellzmRequest.call(this, { method: "DELETE", path: `/webhook-subscriptions/${endpointId}` });
        } catch (error) {
          // The workflow must still stop when TellZM has already removed it or cannot be reached.
          this.logger.warn(`TellZM did not remove the event subscription: ${(error as Error).message}`);
        }
        wd.endpointId = undefined;
        wd.secret = undefined;
        return true;
      },

      async checkExists(this: IHookFunctions): Promise<boolean> {
        const wd = this.getWorkflowStaticData("node");
        return Boolean(wd.endpointId);
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const req = this.getRequestObject();
    const signature = req.headers["x-axon-signature"];
    const secret = this.getWorkflowStaticData("node").secret as string | undefined;
    const body = req.body as IDataObject;
    // TellZM signs the bytes it sends; n8n keeps them in rawBody.
    const signed = req.rawBody ?? JSON.stringify(body);

    // Anyone can call this address, so only an event signed by TellZM starts the workflow.
    if (!secret || typeof signature !== "string" || !verifySignature(secret, signed, signature)) {
      this.getResponseObject().status(401).json({ message: "The signature of this event is missing or wrong" });
      return { noWebhookResponse: true };
    }

    return {
      workflowData: [[{ json: body }]],
    };
  }
}
