import type { INodeProperties } from "n8n-workflow";
import type { Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["raw"], ...(ops ? { operation: ops } : {}) },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: show(),
    default: "call",
    options: [{ name: "Call Tool", value: "call", action: "Call any tool by name" }],
  },
  {
    displayName: "Tool Name",
    name: "tool",
    type: "string",
    required: true,
    default: "list_projects",
    description:
      "Name of the TellZM tool, such as list_projects. All tools: https://tellzm.com/docs/mcp.",
    displayOptions: show(["call"]),
  },
  {
    displayName: "Arguments (JSON)",
    name: "args",
    type: "json",
    default: "{}",
    description: 'Object of arguments to pass to the tool. e.g. { "taskId": "abc" } or { "workspaceSlug": "acme" }.',
    displayOptions: show(["call"]),
  },
];

export const operations: Record<string, Operation> = {
  call: { tool: (f) => f.text("tool") ?? f.fail("Tool Name is empty"), args: (f) => f.object("args") },
};
