import type { INodeProperties } from "n8n-workflow";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("n8n-workflow", () => import("./n8nWorkflow.js"));

import { Tellzm } from "../../nodes/Tellzm/Tellzm.node.js";
import { sleep } from "./n8nWorkflow.js";
import tools from "./tellzmTools.json" with { type: "json" };

type Schema = {
  type?: string | string[];
  enum?: unknown[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
};
type Values = Record<string, unknown>;

const node = new Tellzm();
const properties = node.description.properties;
const ALL_SCOPES = [...new Set(Object.values(tools).map((tool) => tool.scope))].join(" ");

/** Every field the descriptions of the JSON fields name, so the test sees a wrong name. */
const TASK = { title: "T", status: "todo", priority: "HIGH", assigneeId: "u", sectionId: "s", startDate: "2026-01-01T00:00:00Z", dueDate: "2026-01-02T00:00:00Z", estimateMinutes: 5, teamId: "t" };
const PROJECT = { name: "P", description: "d", color: "#111111", icon: "x", defaultView: "LIST", teamId: "t" };
const PAGE = { title: "P", icon: "x", status: "draft", spaceId: "s" };
const EVENT = { title: "E", description: "d", startDate: "2026-01-31", endDate: "2026-01-31", startTime: "09:30", endTime: "10:00", allDay: false, colorOverride: "#111111", recurrenceType: "NONE" };
const BODIES: Record<string, Values> = {
  "task.create": { taskBody: { ...TASK, projectId: "p" } },
  "task.update": { taskBody: { ...TASK, description: "d" } },
  "project.create": { projectBody: PROJECT },
  "project.update": { projectBody: { ...PROJECT, status: "ACTIVE" } },
  "page.create": { pageBody: { ...PAGE, parentPageId: "p", projectId: "p", blocks: [{ type: "paragraph", content: "x" }] } },
  "page.update": { pageBody: { ...PAGE, properties: {} } },
  "page.appendBlocks": { blocksJson: [{ type: "paragraph", content: "Hello" }] },
  "calendar.createEvent": { eventBody: EVENT },
  "calendar.updateEvent": { eventBody: EVENT },
  "calendar.queryRange": { startAt: "2026-01-01T00:00:00.000+01:00", endAt: "2026-01-31" },
  "routine.updateRoutineTask": { routineTaskBody: { title: "t", description: "d", taskType: "REVIEW", assigneeId: "u", config: {} } },
  "dataTable.upsertRecord": { recordValues: { "id of upsertKeyField": "x", other: 1 } },
  "dataTable.bulkRecords": { bulkOps: [{ op: "create", values: {} }, { op: "delete", id: "r" }] },
};

function visible(property: INodeProperties, chosen: Values): boolean {
  return Object.entries(property.displayOptions?.show ?? {}).every(([name, allowed]) => allowed?.includes(chosen[name] as never));
}

/** The fields as a person would leave them: every text filled in, choices at their default. */
function filledIn(resource: string, operation: string, more: Values = {}): Values {
  const chosen: Values = { resource, operation, ...more };
  for (const property of properties) {
    if (property.name in chosen || !visible(property, chosen)) continue;
    chosen[property.name] = property.type === "string" && property.default === "" ? `id of ${property.name}` : property.default;
  }
  return chosen;
}

const mcpAnswer = (data: unknown) => ({ result: { content: [{ type: "text", text: JSON.stringify(data) }] } });

async function run(values: Values, answers: unknown[] = [mcpAnswer({ items: [] })], continueOnFail = false) {
  type Sent = { url: string; headers: Values; body: { params: { name: string; arguments: Values } } };
  const request = vi.fn<[string, Sent], Promise<unknown>>(async () => {
    const answer = answers.length > 1 ? answers.shift() : answers[0];
    if (answer instanceof Error) throw answer;
    return answer;
  });
  const context = {
    getInputData: () => [{ json: {} }],
    getNode: () => ({ name: "TellZM" }),
    getCredentials: async () => ({ tellzmAddress: "https://tellzm.example.com", scope: ALL_SCOPES }),
    continueOnFail: () => continueOnFail,
    getNodeParameter: (name: string, _item: number, fallback?: unknown) => {
      if (!properties.some((property) => property.name === name)) throw new Error(`The node has no field "${name}"`);
      if (name in values) return values[name];
      if (fallback === undefined) throw new Error(`Could not get parameter "${name}"`);
      return fallback;
    },
    helpers: { httpRequestWithAuthentication: request },
  };
  const [items] = await node.execute.call(context as never);
  return { items: items!, request, calls: request.mock.calls.map(([, options]) => options.body.params) };
}

function problems(schema: Schema, value: unknown, at = "arguments"): string[] {
  const type = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  const allowed = schema.type === undefined ? undefined : [schema.type].flat();
  if (allowed && !allowed.includes(type)) return [`${at} is ${type}, not ${allowed.join(" or ")}`];
  if (schema.enum && !schema.enum.includes(value)) return [`${at} is ${String(value)}`];
  if (type === "array") return (value as unknown[]).flatMap((item, i) => problems(schema.items ?? {}, item, `${at}[${i}]`));
  if (type !== "object" || !schema.properties) return [];
  const given = value as Values;
  return [
    ...(schema.required ?? []).filter((name) => !(name in given)).map((name) => `${at}.${name} is missing`),
    ...Object.entries(given).flatMap(([name, inner]) =>
      schema.properties![name] ? problems(schema.properties![name]!, inner, `${at}.${name}`) : [`TellZM does not know ${at}.${name}`],
    ),
  ];
}

const actions = properties
  .filter((property) => property.name === "operation")
  .flatMap((property) =>
    (property.options as Array<{ value: string }>).map((option) => [String(property.displayOptions!.show!["resource"]![0]), option.value]),
  )
  .filter(([resource]) => resource !== "raw") as Array<[string, string]>;

// tellzmTools.json holds the definitions of TellZM's own tools.
describe("every action asks TellZM for something it understands", () => {
  const variants: Array<[string, string, Values]> = [
    ...actions.map(([resource, operation]): [string, string, Values] => [resource, operation, {}]),
    ["task", "list", { projectId: "" }],
    ["page", "get", { includeBlocks: true }],
    ["formProcess", "fireAction", { stageAction: "reject" }],
    ["formProcess", "fireAction", { stageAction: "cancel" }],
    ["formProcess", "transition", { transitionAction: "reject" }],
    ["formProcess", "transition", { transitionAction: "cancel" }],
  ];
  it.each(variants)("%s: %s %j", async (resource, operation, more) => {
    const { calls } = await run(filledIn(resource, operation, { ...BODIES[`${resource}.${operation}`], ...more }));
    expect(calls).toHaveLength(1);
    const tool = (tools as Record<string, { inputSchema: Schema }>)[calls[0]!.name];
    expect(tool, `TellZM has no tool ${calls[0]!.name}`).toBeDefined();
    expect(problems(tool!.inputSchema, calls[0]!.arguments)).toEqual([]);
  });
});

describe("what an action sends", () => {
  it("takes JSON as text and as the value of an expression", async () => {
    for (const taskBody of ['{ "title": "A", "projectId": "p" }', { title: "A", projectId: "p" }]) {
      const { calls } = await run(filledIn("task", "create", { taskBody }), [mcpAnswer({ id: "t" })]);
      expect(calls[0]).toEqual({ name: "create_task", arguments: { title: "A", projectId: "p" } });
    }
  });

  it.each(["{ title: ", "[]", '"text"'])("refuses %s where an object belongs, and sends nothing", async (taskBody) => {
    await expect(run(filledIn("task", "create", { taskBody }))).rejects.toThrow(/taskBody/);
  });

  it("the ID field wins over the same name in the JSON", async () => {
    const { calls } = await run(filledIn("task", "update", { taskId: "right", taskBody: { taskId: "wrong", title: "A" } }));
    expect(calls[0]!.arguments).toEqual({ taskId: "right", title: "A" });
  });

  it("goes to the chosen workspace of the TellZM in the credential, without following a redirect", async () => {
    const { request } = await run(filledIn("project", "list", { workspaceSlug: "acme" }));
    expect(request).toHaveBeenCalledWith(
      "tellzmOAuth2Api",
      expect.objectContaining({
        url: "https://tellzm.example.com/api/mcp",
        disableFollowRedirect: true,
        headers: expect.objectContaining({ "x-tellzm-workspace-slug": "acme" }),
      }),
    );
  });
});

describe("what an action returns", () => {
  it.each([
    ["project", "list", { items: [{ id: 1 }, { id: 2 }] }],
    ["form", "list", [{ id: 1 }, { id: 2 }]],
    ["page", "search", [{ id: 1 }, { id: 2 }]],
    ["formProcess", "listTemplates", [{ id: 1 }, { id: 2 }]],
    ["calendar", "listSubCalendars", { subCalendars: [{ id: 1 }, { id: 2 }], total: 2 }],
    ["calendar", "listEvents", { events: [{ id: 1 }, { id: 2 }], total: 2 }],
    ["calendar", "queryRange", { from: "a", to: "b", entries: [{ id: 1 }, { id: 2 }], meta: {} }],
  ])("%s %s: one item for each entry", async (resource, operation, answer) => {
    const { items } = await run(filledIn(resource, operation), [mcpAnswer(answer)]);
    expect(items).toEqual([1, 2].map((id) => ({ json: { id }, pairedItem: { item: 0 } })));
  });

  it("reads all pages only when asked to", async () => {
    const pages = () => [mcpAnswer({ items: [{ id: 1 }, { id: 2 }], nextCursor: "c" }), mcpAnswer({ items: [{ id: 3 }], nextCursor: null })];
    const all = await run(filledIn("page", "list", { returnAll: true }), pages());
    expect(all.items).toHaveLength(3);
    expect(all.calls.map((call) => call.arguments)).toEqual([{ limit: 100 }, { limit: 100, cursor: "c" }]);
    const two = await run(filledIn("page", "list", { limit: 2 }), pages());
    expect(two.items).toHaveLength(2);
    expect(two.calls).toHaveLength(1);
  });

  it("stops when TellZM gives the same page again and again", async () => {
    const { calls } = await run(filledIn("page", "list", { returnAll: true }), [mcpAnswer({ items: [{ id: 1 }], nextCursor: "c" })]);
    expect(calls).toHaveLength(2);
  });
});

describe("when TellZM does not do it", () => {
  const failed = (httpCode: string, retryAfter?: string) =>
    Object.assign(new Error(`status ${httpCode}`), { httpCode, cause: { response: { headers: { "retry-after": retryAfter } } } });

  beforeEach(() => sleep.mockClear());

  it.each([
    ["a refusal of the tool", { result: { isError: true, content: [{ type: "text", text: "Task not found" }] } }, /Task not found/],
    ["a refusal of the call", { error: { message: "Unknown tool" } }, /Unknown tool/],
    ["a page that is not TellZM", "<html>", /not from TellZM/],
    ["a revoked sign-in", failed("401"), /sign in again/],
    ["another error", failed("500"), /status 500/],
  ])("%s stops the workflow", async (_name, answer, message) => {
    await expect(run(filledIn("task", "get"), [answer])).rejects.toThrow(message);
  });

  it("continues with the error as an item where the workflow says so", async () => {
    const { items } = await run(filledIn("task", "get"), [failed("500")], true);
    expect(items).toEqual([{ json: { error: "status 500" }, pairedItem: { item: 0 } }]);
  });

  it("waits as long as TellZM asks, once", async () => {
    const { items } = await run(filledIn("task", "get"), [failed("429", "7"), mcpAnswer({ id: "t" })]);
    expect(items[0]!.json).toEqual({ id: "t" });
    expect(sleep.mock.calls).toEqual([[7000]]);
    await expect(run(filledIn("task", "get"), [failed("429")])).rejects.toThrow(/429/);
  });
});
