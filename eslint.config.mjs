import { n8nCommunityNodesPlugin } from "@n8n/eslint-plugin-community-nodes";
import n8nNodesBase from "eslint-plugin-n8n-nodes-base";
import tseslint from "typescript-eslint";

// The rules n8n checks a published version with, see "Verification by n8n" in RELEASING.md.
const n8n = n8nCommunityNodesPlugin.configs.recommended;

export default tseslint.config(
  { ignores: ["dist"] },
  { linterOptions: { reportUnusedDisableDirectives: "off" }, plugins: { "n8n-nodes-base": n8nNodesBase } },
  { files: ["**/*.ts"], extends: [tseslint.configs.recommended, n8n], rules: { "no-console": "error" } },
  {
    files: ["package.json"],
    extends: [n8n],
    rules: n8nNodesBase.configs.community.rules,
    languageOptions: { parser: tseslint.parser, parserOptions: { extraFileExtensions: [".json"] } },
  },
  {
    files: ["credentials/**/*.ts"],
    rules: {
      ...n8nNodesBase.configs.credentials.rules,
      "n8n-nodes-base/cred-class-field-documentation-url-miscased": "off",
      "n8n-nodes-base/cred-class-field-type-options-password-missing": "off",
    },
  },
  {
    files: ["nodes/**/*.ts"],
    rules: {
      ...n8nNodesBase.configs.nodes.rules,
      "n8n-nodes-base/node-class-description-inputs-wrong-regular-node": "off",
      "n8n-nodes-base/node-class-description-outputs-wrong": "off",
      "n8n-nodes-base/node-param-type-options-max-value-present": "off",
    },
  },
  {
    // Not solved: TellZM has no REST API for connected apps yet. n8n's own scanner reports this as an
    // error, so the package cannot be verified until it has one. A warning keeps it in sight here.
    files: ["nodes/Tellzm/helpers/mcpCall.ts"],
    rules: { "@n8n/community-nodes/no-mcp-protocol-client": "warn" },
  },
);
