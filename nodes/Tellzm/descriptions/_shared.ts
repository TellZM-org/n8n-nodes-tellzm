// Shared property fragments used by every per-module description file.
// Keeping these centralized so adding a new module is "register the resource
// + ship operations" without rebuilding the resource dropdown.

import type { INodeProperties } from "n8n-workflow";

// Filled from the workspaces this credential may use.
export const WORKSPACE_SLUG_OPTION: INodeProperties = {
  displayName: "Workspace Name or ID",
  name: "workspaceSlug",
  type: "options",
  noDataExpression: true,
  typeOptions: {
    loadOptionsMethod: "loadWorkspaces",
  },
  default: "",
  description: 'The workspace this operation targets. Choose from the list of workspaces this credential is authorized for (configured during OAuth consent). Choose from the list, or specify an ID using an expression. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
};

// Master resource dropdown. Order is the n8n display order — group by domain.
export const RESOURCE_OPTIONS: INodeProperties = {
  displayName: "Resource",
  name: "resource",
  type: "options",
  noDataExpression: true,
  default: "task",
  options: [
    { name: "Calendar", value: "calendar", description: 'Sub-calendars + calendar events' },
    { name: "Data Table", value: "dataTable", description: 'Bases / data tables with views and records' },
    { name: "Form", value: "form", description: 'Custom forms + their submissions' },
    { name: "Form-Process", value: "formProcess", description: 'Multi-stage processes triggered by forms' },
    { name: "Page", value: "page", description: 'Pages with blocks, comments, version history' },
    { name: "Project", value: "project", description: 'Containers for tasks and sections' },
    { name: "Raw API", value: "raw", description: 'Make any HTTP request the credential\'s scopes allow' },
    { name: "Routine", value: "routine", description: 'Recurring rituals — daily standups, weekly retros, etc' },
    { name: "Task", value: "task", description: 'Tasks within projects, with assignees, due dates, status, priority, tags' },
  ],
};

// Type for one description module's export. Each module exports
//   - properties: INodeProperties[] (operation dropdown + per-op params)
//   - handlers: Record<operation-id, async handler>
// The handlers run inside Axon.node.ts's execute() loop.
export type ModuleDescription = {
  properties: INodeProperties[];
};
