import type { INodeProperties } from "n8n-workflow";
import { pagedFields, type Operation } from "../helpers/operation.js";

const show = (ops?: string[]): INodeProperties["displayOptions"] => ({
  show: { resource: ["formProcess"], ...(ops ? { operation: ops } : {}) },
});

export const properties: INodeProperties[] = [
  {
    displayName: "Operation",
    name: "operation",
    type: "options",
    noDataExpression: true,
    displayOptions: show(),
    default: "listTemplates",
    options: [
      { name: "Archive Template", value: "archiveTemplate", description: "Mark a template as archived", action: "Archive a template" },
      { name: "Fire Action", value: "fireAction", description: "Advance / approve / reject / cancel a stage", action: "Fire a stage action" },
      { name: "Get Instance", value: "getInstance", action: "Get an instance" },
      { name: "Get Template", value: "getTemplate", action: "Get a template" },
      { name: "List Instances", value: "listInstances", action: "List instances" },
      { name: "List Templates", value: "listTemplates", action: "List templates" },
      { name: "Transition", value: "transition", description: "Submit, reject or cancel at a chosen step", action: "Move an instance on" },
      { name: "Trigger", value: "trigger", description: "Fire a new form-process instance from a published template", action: "Trigger an instance" },
    ],
  },
  {
    displayName: "Template ID",
    name: "templateId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the form-process template',
    displayOptions: show(["archiveTemplate", "getTemplate", "listInstances", "trigger"]),
  },
  {
    displayName: "Instance ID",
    name: "instanceId",
    type: "string",
    required: true,
    default: "",
    description: 'The ID of the form-process instance',
    displayOptions: show(["getInstance", "fireAction", "transition"]),
  },
  {
    displayName: "Trigger Payload (JSON)",
    name: "triggerPayload",
    type: "json",
    default: "{}",
    required: true,
    description: "Field values for the form that triggers this process",
    displayOptions: show(["trigger"]),
  },
  {
    displayName: "Action",
    name: "stageAction",
    type: "options",
    required: true,
    default: "approve",
    description: "Which stage action to fire on the current node",
    options: [
      { name: "Cancel", value: "cancel" },
      { name: "Complete", value: "approve" },
      { name: "Reject", value: "reject" },
      { name: "Request", value: "request" },
      { name: "Review", value: "review" },
    ],
    displayOptions: show(["fireAction"]),
  },
  {
    displayName: "Action Note",
    name: "actionNote",
    type: "string",
    default: "",
    description: "Optional note attached to the action",
    displayOptions: show(["fireAction"]),
  },
  {
    displayName: "Step Reference",
    name: "nodeRef",
    type: "string",
    required: true,
    default: "",
    description: "The reference of the step in the process, as Get Instance shows it",
    displayOptions: show(["transition"]),
  },
  {
    displayName: "Transition",
    name: "transitionAction",
    type: "options",
    required: true,
    default: "submit",
    options: [
      { name: "Cancel", value: "cancel" },
      { name: "Reject", value: "reject" },
      { name: "Submit", value: "submit" },
    ],
    displayOptions: show(["transition"]),
  },
  {
    displayName: "Return to Step",
    name: "toNodeRef",
    type: "string",
    required: true,
    default: "",
    description: "The reference of the earlier step the process goes back to",
    displayOptions: { show: { resource: ["formProcess"], operation: ["transition"], transitionAction: ["reject"] } },
  },
  {
    displayName: "Values (JSON)",
    name: "transitionValues",
    type: "json",
    default: "{}",
    description: "Form values that go with this step",
    displayOptions: { show: { resource: ["formProcess"], operation: ["transition"], transitionAction: ["submit"] } },
  },
  ...pagedFields("formProcess", ["listInstances"]),
];

export const operations: Record<string, Operation> = {
  listTemplates: { tool: "list_form_process_templates", scope: "forms.read", list: "items" },
  getTemplate: {
    tool: "get_form_process_template",
    scope: "forms.read",
    args: (f) => ({ template_id: f.text("templateId") }),
  },
  listInstances: {
    tool: "list_form_process_instances",
    scope: "forms.read",
    args: (f) => ({ template_id: f.text("templateId") }),
    paged: true,
  },
  getInstance: {
    tool: "get_form_process_instance",
    scope: "forms.read",
    args: (f) => ({ instance_id: f.text("instanceId") }),
  },
  trigger: {
    tool: "trigger_form_process",
    scope: "forms.write",
    args: (f) => ({ template_id: f.text("templateId"), values: f.object("triggerPayload") }),
  },
  fireAction: {
    tool: "fire_form_process_action",
    scope: "forms.write",
    args: (f) => {
      const action = f.text("stageAction");
      return {
        instance_id: f.text("instanceId"),
        // Saved workflows hold "approve"; TellZM calls it "complete".
        action_type: action === "approve" ? "complete" : action,
        comment: f.text("actionNote"),
        reason: action === "reject" || action === "cancel" ? f.text("actionNote") : undefined,
      };
    },
  },
  transition: {
    tool: "transition_form_process_instance",
    scope: "forms.write",
    args: (f) => {
      const action = f.text("transitionAction");
      return {
        instance_id: f.text("instanceId"),
        node_ref: f.text("nodeRef"),
        action,
        to_node_ref: action === "reject" ? f.text("toNodeRef") : undefined,
        values: action === "submit" ? f.object("transitionValues") : undefined,
      };
    },
  },
  archiveTemplate: {
    tool: "archive_form_process_template",
    scope: "forms.write",
    args: (f) => ({ template_id: f.text("templateId") }),
    done: { ok: true, archived: true },
  },
};
