import type { INodeProperties } from "n8n-workflow";
import type { Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["project"], ...(ops ? { operation: ops } : {}) },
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
      { name: "Archive", value: "archive", action: "Archive a project" },
      { name: "Create", value: "create", action: "Create a project" },
      { name: "Get", value: "get", action: "Get a project" },
      { name: "List", value: "list", action: "List projects" },
      { name: "Update", value: "update", action: "Update a project" },
    ],
  },
  {
    displayName: "Project ID",
    name: "projectId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the project',
    displayOptions: show(["archive", "get", "update"]),
  },
  {
    displayName: "Project Body (JSON)",
    name: "projectBody",
    type: "json",
    default: '{\n  "name": ""\n}',
    required: true,
    description: "Project fields: name (required to create a project), description, color, icon, defaultView, teamId. When changing a project also status: ACTIVE or ARCHIVED.",
    displayOptions: show(["create", "update"]),
  },
];

export const operations: Record<string, Operation> = {
  get: { tool: "get_project", scope: "projects.read", args: (f) => ({ projectId: f.text("projectId") }) },
  list: { tool: "list_projects", scope: "projects.read", list: "items" },
  create: { tool: "create_project", scope: "projects.write", args: (f) => f.object("projectBody") },
  update: {
    tool: "update_project",
    scope: "projects.write",
    args: (f) => ({ ...f.object("projectBody"), projectId: f.text("projectId") }),
  },
  archive: {
    tool: "update_project",
    scope: "projects.write",
    args: (f) => ({ projectId: f.text("projectId"), status: "ARCHIVED" }),
  },
};
