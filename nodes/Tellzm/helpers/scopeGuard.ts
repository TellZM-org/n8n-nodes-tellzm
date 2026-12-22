import { NodeOperationError } from "n8n-workflow";
import type { Context } from "./request.js";

/** Says which permission is missing before anything is sent. TellZM checks it again. */
export async function assertScope(this: Context, required: string): Promise<void> {
  const creds = (await this.getCredentials("tellzmOAuth2Api")) as { scope?: string };
  const granted = new Set((creds.scope ?? "").split(/\s+/).filter(Boolean));
  if (!granted.has(required)) {
    throw new NodeOperationError(
      this.getNode(),
      `This operation requires the "${required}" scope, but the credential doesn't have it.`,
      {
        description:
          "Edit the TellZM credential, add the missing scope to the Scope field, and sign in again.",
      },
    );
  }
}
