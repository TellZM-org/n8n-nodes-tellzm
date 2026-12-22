import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeProperties } from "n8n-workflow";
import { NodeOperationError } from "n8n-workflow";
import { mcpCall } from "./mcpCall.js";
import { assertScope } from "./scopeGuard.js";

/** Reads the fields a person filled in for one item. */
export type Fields = {
  /** A text or choice; empty counts as not given. */
  text(name: string): string | undefined;
  flag(name: string): boolean;
  /** A JSON field: n8n gives the text a person typed, or the value of an expression. */
  json(name: string): unknown;
  object(name: string): Record<string, unknown>;
  list(name: string): unknown[];
  fail(message: string): never;
};

export type Operation = {
  tool: string | ((fields: Fields) => string);
  /** Without it, TellZM alone decides. */
  scope?: string;
  args?: (fields: Fields) => Record<string, unknown>;
  /** The answer is a list, one item each: under this name, or the answer itself. */
  list?: string;
  /** TellZM gives this list in pages; the node has the fields Return All and Limit. */
  paged?: true;
  /** What to return where TellZM's own answer says nothing useful. */
  done?: IDataObject;
};

const PAGE_SIZE = 100;

export function pagedFields(resource: string, operation: string[]): INodeProperties[] {
  return [
    {
      displayName: "Return All",
      name: "returnAll",
      type: "boolean",
      default: false,
      description: "Whether to return all results or only up to a given limit",
      displayOptions: { show: { resource: [resource], operation } },
    },
    {
      displayName: "Limit",
      name: "limit",
      type: "number",
      typeOptions: { minValue: 1 },
      default: 50,
      description: "Max number of results to return",
      displayOptions: { show: { resource: [resource], operation, returnAll: [false] } },
    },
  ];
}

export async function runOperation(
  this: IExecuteFunctions,
  itemIndex: number,
  operation: Operation,
): Promise<INodeExecutionData[]> {
  if (operation.scope) await assertScope.call(this, operation.scope);
  const fields = fieldsOf(this, itemIndex);
  const tool = typeof operation.tool === "string" ? operation.tool : operation.tool(fields);
  const args = withoutMissing(operation.args?.(fields) ?? {});
  const call = async (more: Record<string, unknown> = {}) =>
    await mcpCall.call(this, itemIndex, tool, { ...args, ...more });

  let results: unknown[];
  if (operation.paged) results = await allPages(call, wantedCount(this, itemIndex));
  else if (operation.list) results = listIn(await call(), operation.list);
  else results = [operation.done ? (await call(), { ...args, ...operation.done }) : await call()];

  return results.map((result) => ({
    json: (typeof result === "object" && result !== null && !Array.isArray(result)
      ? result
      : { result }) as IDataObject,
    pairedItem: { item: itemIndex },
  }));
}

function wantedCount(context: IExecuteFunctions, itemIndex: number): number {
  const all = context.getNodeParameter("returnAll", itemIndex, false) as boolean;
  return all ? Infinity : (context.getNodeParameter("limit", itemIndex, 50) as number);
}

async function allPages(
  call: (more: Record<string, unknown>) => Promise<unknown>,
  wanted: number,
): Promise<unknown[]> {
  const results: unknown[] = [];
  let cursor: string | undefined;
  while (results.length < wanted) {
    const limit = Math.min(PAGE_SIZE, wanted - results.length);
    const page = (await call(cursor ? { limit, cursor } : { limit })) as { nextCursor?: string | null };
    results.push(...listIn(page, "items"));
    // The same cursor again would never end.
    if (!page?.nextCursor || page.nextCursor === cursor) break;
    cursor = page.nextCursor;
  }
  return results.slice(0, wanted);
}

function listIn(answer: unknown, name: string): unknown[] {
  const list = Array.isArray(answer) ? answer : (answer as Record<string, unknown> | null)?.[name];
  return Array.isArray(list) ? list : [];
}

function withoutMissing(args: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(args).filter(([, value]) => value !== undefined));
}

function fieldsOf(context: IExecuteFunctions, itemIndex: number): Fields {
  const fail = (message: string): never => {
    throw new NodeOperationError(context.getNode(), message, { itemIndex });
  };
  const json = (name: string): unknown => {
    const value = context.getNodeParameter(name, itemIndex);
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value);
    } catch {
      return fail(`The field "${name}" is not valid JSON`);
    }
  };
  return {
    fail,
    json,
    text: (name) => (context.getNodeParameter(name, itemIndex, "") as string) || undefined,
    flag: (name) => context.getNodeParameter(name, itemIndex, false) as boolean,
    object(name) {
      const value = json(name);
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return fail(`The field "${name}" must be a JSON object, such as { "name": "value" }`);
      }
      return value as Record<string, unknown>;
    },
    list(name) {
      const value = json(name);
      return Array.isArray(value) ? value : fail(`The field "${name}" must be a JSON list, such as [ … ]`);
    },
  };
}
