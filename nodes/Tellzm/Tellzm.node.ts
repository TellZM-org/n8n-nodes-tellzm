import type {
  IExecuteFunctions,
  ILoadOptionsFunctions,
  INodeExecutionData,
  INodePropertyOptions,
  INodeType,
  INodeTypeDescription,
} from "n8n-workflow";
import { NodeConnectionTypes, NodeOperationError } from "n8n-workflow";

import { runOperation, type Operation } from "./helpers/operation.js";
import { tellzmRequest } from "./helpers/request.js";
import { axonNodeProperties } from "./descriptions/_index.js";
import * as tasks from "./descriptions/tasks.js";
import * as projects from "./descriptions/projects.js";
import * as forms from "./descriptions/forms.js";
import * as formProcess from "./descriptions/form-process.js";
import * as pages from "./descriptions/pages.js";
import * as dataTables from "./descriptions/data-tables.js";
import * as calendar from "./descriptions/calendar.js";
import * as routines from "./descriptions/routines.js";
import * as raw from "./descriptions/raw.js";

const OPERATIONS: Record<string, Record<string, Operation>> = {
  task: tasks.operations,
  project: projects.operations,
  form: forms.operations,
  formProcess: formProcess.operations,
  page: pages.operations,
  dataTable: dataTables.operations,
  calendar: calendar.operations,
  routine: routines.operations,
  raw: raw.operations,
};

export class Tellzm implements INodeType {
  description: INodeTypeDescription = {
    displayName: "TellZM",
    name: "tellzm",
    icon: { light: "file:tellzm.svg", dark: "file:tellzm.dark.svg" },
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter.operation + ": " + $parameter.resource}}',
    description: "Read, create, update, and act on TellZM entities.",
    defaults: { name: "Tellzm" },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: "tellzmOAuth2Api", required: true }],
    properties: axonNodeProperties,
  };

  // Populates the Workspace dropdown from /mcp/whoami, so the UI always
  // mirrors the credential's effective allow-list (mode + ids).
  methods = {
    loadOptions: {
      async loadWorkspaces(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
        const res = (await tellzmRequest.call(this, { method: "GET", path: "/mcp/whoami" })) as {
          data?: {
            workspaces?: Array<{ id: string; name: string; slug: string; isPersonal?: boolean }>;
          };
        };
        const list = res?.data?.workspaces ?? [];
        if (list.length === 0) {
          return [
            {
              name: "No Workspaces: Sign in Again in the Credential",
              value: "",
            },
          ];
        }
        return list.map((w) => ({
          name: w.isPersonal ? `${w.name} (Personal)` : w.name,
          value: w.slug,
          description: `Workspace slug: ${w.slug}`,
        }));
      },
    },
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter("resource", i) as string;
        const name = this.getNodeParameter("operation", i) as string;
        const operation = OPERATIONS[resource]?.[name];
        if (!operation) {
          throw new NodeOperationError(this.getNode(), `This node cannot do "${name}" with "${resource}"`, {
            itemIndex: i,
          });
        }
        returnData.push(...(await runOperation.call(this, i, operation)));
      } catch (error) {
        if (!this.continueOnFail()) throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
        returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
      }
    }
    return [returnData];
  }
}
