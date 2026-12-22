import type { INodeProperties } from "n8n-workflow";
import type { Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["routine"], ...(ops ? { operation: ops } : {}) },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: show(),
    default: "list",
    options: [
      { name: "Get", value: "get", action: "Get a routine" },
      { name: "List", value: "list", action: "List routines" },
      { name: "List Runs", value: "listRuns", action: "List runs" },
      { name: "Submit Task Value", value: "submitTaskValue", action: "Submit a routine task value" },
      { name: "Update Routine Task", value: "updateRoutineTask", action: "Update a routine task" },
    ],
  },
  {
    displayName: "Routine ID",
    name: "routineId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the routine',
    displayOptions: show(["get", "listRuns"]),
  },
  {
    displayName: "Run ID",
    name: "runId",
    type: "string",
    default: "",
    description: 'The ID of the routine run. Empty means the latest open run.',
    displayOptions: show(["submitTaskValue"]),
  },
  {
    displayName: "Task ID",
    name: "routineTaskId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the routine task',
    displayOptions: show(["submitTaskValue", "updateRoutineTask"]),
  },
  {
    displayName: "Task Value (JSON)",
    name: "taskValue",
    type: "json",
    default: "{}",
    required: true,
    description: "The value to submit: a number, true or false, a text in quotes, or an object",
    displayOptions: show(["submitTaskValue"]),
  },
  {
    displayName: "Routine Task Body (JSON)",
    name: "routineTaskBody",
    type: "json",
    default: "{}",
    required: true,
    description: "Routine task fields to change: title, description, taskType, assigneeId, config",
    displayOptions: show(["updateRoutineTask"]),
  },
];

export const operations: Record<string, Operation> = {
  get: { tool: "get_routine", scope: "routines.read", args: (f) => ({ routineId: f.text("routineId") }) },
  list: { tool: "list_routines", scope: "routines.read", list: "items" },
  listRuns: {
    tool: "list_routine_runs",
    scope: "routines.read",
    args: (f) => ({ routineId: f.text("routineId") }),
    list: "items",
  },
  submitTaskValue: {
    tool: "submit_routine_task_value",
    scope: "datapoints.write",
    args: (f) => ({ routineTaskId: f.text("routineTaskId"), runId: f.text("runId"), value: f.json("taskValue") }),
  },
  updateRoutineTask: {
    tool: "update_routine_task",
    scope: "routines.write",
    args: (f) => ({ ...f.object("routineTaskBody"), routineTaskId: f.text("routineTaskId") }),
  },
};
