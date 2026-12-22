import type { INodeProperties } from "n8n-workflow";
import { pagedFields, type Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["dataTable"], ...(ops ? { operation: ops } : {}) },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: show(),
    default: "listTables",
    options: [
      { name: "Bulk Records", value: "bulkRecords", action: 'Create update and delete many records' },
      { name: "Create Record", value: "createRecord", action: "Create a record" },
      { name: "Delete Record", value: "deleteRecord", action: "Delete a record" },
      { name: "Get Record", value: "getRecord", action: "Get a record" },
      { name: "Get Table", value: "getTable", action: "Get a table" },
      { name: "List Records", value: "listRecords", action: "List records" },
      { name: "List Tables", value: "listTables", action: "List tables" },
      { name: "Update Record", value: "updateRecord", action: "Update a record" },
      { name: "Upsert Record", value: "upsertRecord", action: "Create or update a record" },
    ],
  },
  {
    displayName: "Table ID",
    name: "tableId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the data table',
    displayOptions: show(["bulkRecords", "createRecord", "getTable", "listRecords", "upsertRecord"]),
  },
  {
    displayName: "Record ID",
    name: "recordId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the record',
    displayOptions: show(["getRecord", "updateRecord", "deleteRecord"]),
  },
  {
    displayName: "Record Values (JSON)",
    name: "recordValues",
    type: "json",
    default: "{}",
    required: true,
    description: "Object with the ID of each field and its value. Get Table shows the IDs of the fields.",
    displayOptions: show(["createRecord", "updateRecord", "upsertRecord"]),
  },
  {
    displayName: "Match Field ID",
    name: "upsertKeyField",
    type: "string",
    required: true,
    default: "",
    description: "ID of the field that finds the existing record. Its value comes from the record values.",
    displayOptions: show(["upsertRecord"]),
  },
  {
    displayName: "Bulk Operations (JSON Array)",
    name: "bulkOps",
    type: "json",
    default: "[]",
    required: true,
    description: "List of up to 1000 changes: op (create, update or delete), values, and for update and delete the record",
    hint: '[{"op": "create", "values": {}}, {"op": "update", "id": "", "values": {}}, {"op": "delete", "id": ""}]',
    displayOptions: show(["bulkRecords"]),
  },
  ...pagedFields("dataTable", ["listRecords"]),
];

export const operations: Record<string, Operation> = {
  listTables: { tool: "list_base_tables", scope: "base.read", list: "items" },
  getTable: { tool: "get_base_table", scope: "base.read", args: (f) => ({ tableId: f.text("tableId") }) },
  listRecords: {
    tool: "list_base_records",
    scope: "base.read",
    args: (f) => ({ sourceKind: "custom", sourceId: f.text("tableId") }),
    paged: true,
  },
  getRecord: { tool: "get_base_record", scope: "base.read", args: (f) => ({ recordId: f.text("recordId") }) },
  createRecord: {
    tool: "create_base_record",
    scope: "base.write",
    args: (f) => ({ tableId: f.text("tableId"), values: f.object("recordValues") }),
  },
  updateRecord: {
    tool: "update_base_record",
    scope: "base.write",
    args: (f) => ({ recordId: f.text("recordId"), values: f.object("recordValues") }),
  },
  upsertRecord: {
    tool: "upsert_base_record",
    scope: "base.write",
    args: (f) => {
      const values = f.object("recordValues");
      const field = f.text("upsertKeyField") ?? "";
      if (!(field in values)) return f.fail(`The record values have no value for the match field "${field}"`);
      return { tableId: f.text("tableId"), match: { [field]: values[field] }, values };
    },
  },
  deleteRecord: {
    tool: "delete_base_record",
    scope: "base.write",
    args: (f) => ({ recordId: f.text("recordId") }),
    done: { ok: true, deleted: true },
  },
  bulkRecords: {
    tool: "bulk_records",
    scope: "base.write",
    args: (f) => ({ tableId: f.text("tableId"), operations: f.list("bulkOps") }),
  },
};
