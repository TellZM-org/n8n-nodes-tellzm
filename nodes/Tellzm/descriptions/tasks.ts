import type { INodeProperties } from "n8n-workflow";
import type { Operation } from "../helpers/operation.js";

const showOn = (resource: string, ops?: string[]): INodeProperties["displayOptions"] => ({
  show: {
    resource: [resource],
    ...(ops ? { operation: ops } : {}),
  },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: showOn("task"),
    default: "list",
    options: [
      { name: "Complete", value: "complete", description: "Mark a task as done", action: "Complete a task" },
      { name: "Create", value: "create", description: "Create a new task", action: "Create a task" },
      { name: "Delete", value: "delete", description: "Soft-delete a task", action: "Delete a task" },
      { name: "Get", value: "get", description: 'Get one task by ID', action: "Get a task" },
      { name: "List", value: "list", description: "List tasks of one project, or of the whole workspace", action: "List tasks" },
      { name: "Search", value: "search", description: "Search the tasks of the workspace by title", action: "Search tasks" },
      { name: "Update", value: "update", description: "Update an existing task", action: "Update a task" },
    ],
  },
  {
    displayName: "Task ID",
    name: "taskId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the task',
    displayOptions: showOn("task", ["get", "update", "delete", "complete"]),
  },
  {
    displayName: "Project ID",
    name: "projectId",
    type: "string",
    default: "",
    description: "Filter to tasks in this project (optional)",
    displayOptions: showOn("task", ["list"]),
  },
  {
    displayName: "Status",
    name: "status",
    type: "options",
    default: "",
    description: "Filter to tasks with this status",
    options: [
      { name: "(Any)", value: "" },
      { name: "Done", value: "done" },
      { name: "In Progress", value: "in_progress" },
      { name: "In Review", value: "in_review" },
      { name: "Todo", value: "todo" },
    ],
    displayOptions: showOn("task", ["list"]),
  },
  {
    displayName: "Assignee ID",
    name: "assigneeId",
    type: "string",
    default: "",
    description: "Filter to tasks assigned to this user (optional)",
    displayOptions: showOn("task", ["list"]),
  },
  {
    displayName: "Search Query",
    name: "q",
    type: "string",
    required: true,
    default: "",
    description: "Text to search for in task titles",
    displayOptions: showOn("task", ["search"]),
  },
  {
    displayName: "Task Body (JSON)",
    name: "taskBody",
    type: "json",
    default: '{\n  "title": ""\n}',
    required: true,
    description: "Task fields: title, status, priority, assigneeId, sectionId, startDate, dueDate, estimateMinutes, teamId. To create a task, title and projectId are required. To change one, give only what changes; description is possible too.",
    displayOptions: showOn("task", ["create", "update"]),
  },
];

export const operations: Record<string, Operation> = {
  get: { tool: "get_task", scope: "tasks.read", args: (f) => ({ taskId: f.text("taskId") }) },
  list: {
    // list_tasks needs a project; without one, the tasks of the workspace.
    tool: (f) => (f.text("projectId") ? "list_tasks" : "search_tasks"),
    scope: "tasks.read",
    args: (f) => ({ projectId: f.text("projectId"), status: f.text("status"), assigneeId: f.text("assigneeId") }),
    list: "items",
  },
  search: { tool: "search_tasks", scope: "tasks.read", args: (f) => ({ search: f.text("q") }), list: "items" },
  create: { tool: "create_task", scope: "tasks.write", args: (f) => f.object("taskBody") },
  update: {
    tool: "update_task",
    scope: "tasks.write",
    args: (f) => ({ ...f.object("taskBody"), taskId: f.text("taskId") }),
  },
  delete: {
    tool: "delete_task",
    scope: "tasks.write",
    args: (f) => ({ taskId: f.text("taskId") }),
    done: { ok: true, deleted: true },
  },
  complete: { tool: "update_task", scope: "tasks.write", args: (f) => ({ taskId: f.text("taskId"), status: "done" }) },
};
