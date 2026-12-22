import type { INodeProperties } from "n8n-workflow";
import { pagedFields, type Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["form"], ...(ops ? { operation: ops } : {}) },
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
      { name: "Delete Submission", value: "deleteSubmission", action: "Delete a submission" },
      { name: "Get", value: "get", action: "Get a form" },
      { name: "List", value: "list", action: "List forms" },
      { name: "List Submissions", value: "listSubmissions", action: "List form submissions" },
      { name: "Submit", value: "submit", action: "Submit a form" },
    ],
  },
  {
    displayName: "Form ID",
    name: "formId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the form',
    displayOptions: show(["deleteSubmission", "get", "listSubmissions", "submit"]),
  },
  {
    displayName: "Submission ID",
    name: "submissionId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the submission',
    displayOptions: show(["deleteSubmission"]),
  },
  {
    displayName: "Submission Values (JSON)",
    name: "submissionValues",
    type: "json",
    default: "{}",
    required: true,
    description: "Object mapping form field keys to values, e.g. { name: 'Alice', amount: 42 }",
    displayOptions: show(["submit"]),
  },
  ...pagedFields("form", ["listSubmissions"]),
];

export const operations: Record<string, Operation> = {
  get: { tool: "forms_get", scope: "forms.read", args: (f) => ({ form_id: f.text("formId") }) },
  list: { tool: "forms_list", scope: "forms.read", list: "items" },
  listSubmissions: {
    tool: "submissions_list",
    scope: "forms.read",
    args: (f) => ({ form_id: f.text("formId") }),
    paged: true,
  },
  submit: {
    tool: "submissions_submit",
    scope: "forms.write",
    args: (f) => ({ form_id: f.text("formId"), values: f.object("submissionValues") }),
  },
  deleteSubmission: {
    tool: "submissions_delete",
    scope: "forms.write",
    args: (f) => ({ form_id: f.text("formId"), submission_id: f.text("submissionId") }),
    done: { ok: true, deleted: true },
  },
};
