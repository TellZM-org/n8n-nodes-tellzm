import type { INodeProperties } from "n8n-workflow";
import { pagedFields, type Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["page"], ...(ops ? { operation: ops } : {}) },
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
      { name: "Append Blocks", value: "appendBlocks", action: "Append blocks to a page" },
      { name: "Archive", value: "delete", action: "Archive a page" },
      { name: "Create", value: "create", action: "Create a page" },
      { name: "Get", value: "get", action: "Get a page" },
      { name: "List", value: "list", action: "List pages" },
      { name: "Search", value: "search", action: "Search pages" },
      { name: "Update", value: "update", action: "Update a page" },
    ],
  },
  {
    displayName: "Page ID",
    name: "pageId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the page',
    displayOptions: show(["get", "update", "delete", "appendBlocks"]),
  },
  {
    displayName: "Search Query",
    name: "q",
    type: "string",
    required: true,
    default: "",
    description: "Text to search for",
    displayOptions: show(["search"]),
  },
  {
    displayName: "Include Blocks",
    name: "includeBlocks",
    type: "boolean",
    default: false,
    description: "Whether to include the full block tree in the response",
    displayOptions: show(["get"]),
  },
  {
    displayName: "Page Body (JSON)",
    name: "pageBody",
    type: "json",
    default: '{\n  "title": ""\n}',
    required: true,
    description: "Page fields: title, icon, status (draft, published or archived), spaceId. When creating a page also parentPageId, projectId and blocks; when changing one also properties.",
    displayOptions: show(["create", "update"]),
  },
  {
    displayName: "Blocks (JSON Array)",
    name: "blocksJson",
    type: "json",
    default: "[]",
    required: true,
    description: 'Array of block objects to append, e.g. [{"type":"paragraph","content":"Hello"}]',
    displayOptions: show(["appendBlocks"]),
  },
  ...pagedFields("page", ["list"]),
];

export const operations: Record<string, Operation> = {
  get: {
    tool: (f) => (f.flag("includeBlocks") ? "get_page_blocks" : "get_page"),
    scope: "pages.read",
    args: (f) => ({ pageId: f.text("pageId") }),
  },
  list: { tool: "list_pages", scope: "pages.read", paged: true },
  search: { tool: "search_pages", scope: "pages.read", args: (f) => ({ query: f.text("q") }), list: "items" },
  create: { tool: "create_page", scope: "pages.write", args: (f) => f.object("pageBody") },
  update: {
    tool: "update_page",
    scope: "pages.write",
    args: (f) => ({ ...f.object("pageBody"), pageId: f.text("pageId") }),
  },
  delete: {
    tool: "archive_page",
    scope: "pages.write",
    args: (f) => ({ pageId: f.text("pageId") }),
    done: { ok: true, archived: true },
  },
  appendBlocks: {
    tool: "append_blocks",
    scope: "pages.write",
    args: (f) => ({ pageId: f.text("pageId"), blocks: f.list("blocksJson") }),
  },
};
