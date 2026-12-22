import type { IExecuteFunctions } from "n8n-workflow";
import { NodeOperationError } from "n8n-workflow";
import { tellzmRequest } from "./request.js";

type Answer = {
  result?: { content?: Array<{ type: string; text?: string }>; isError?: boolean };
  error?: { message: string };
};

/**
 * Calls one TellZM tool. TellZM accepts the sign-in of a connected app only on this endpoint, where
 * its permissions and its workspaces are checked; the REST routes of the web app refuse it.
 */
export async function mcpCall(
  this: IExecuteFunctions,
  itemIndex: number,
  tool: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const workspace = this.getNodeParameter("workspaceSlug", itemIndex, "") as string;
  const answer = (await tellzmRequest.call(this, {
    method: "POST",
    path: "/mcp",
    headers: {
      accept: "application/json, text/event-stream",
      ...(workspace ? { "x-tellzm-workspace-slug": workspace } : {}),
    },
    body: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } },
  })) as Answer | null;

  const text = answer?.result?.content?.find((part) => part.type === "text")?.text;
  if (answer?.error || answer?.result?.isError) {
    throw new NodeOperationError(this.getNode(), answer.error?.message ?? text ?? "TellZM refused the request", {
      itemIndex,
    });
  }
  if (!answer?.result) {
    throw new NodeOperationError(
      this.getNode(),
      "The answer is not from TellZM. Check the TellZM address in the credential.",
      { itemIndex },
    );
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
