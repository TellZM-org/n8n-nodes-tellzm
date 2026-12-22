import type {
  IDataObject,
  IExecuteFunctions,
  IHookFunctions,
  IHttpRequestOptions,
  ILoadOptionsFunctions,
  JsonObject,
} from "n8n-workflow";
import { NodeApiError, NodeOperationError, sleep } from "n8n-workflow";
import { requestUrl } from "./tellzmUrls.js";

export type Context = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions;

const LONGEST_WAIT_SECONDS = 60;

/** One request to the TellZM of the credential, with its sign-in. Repeated once when TellZM asks to wait. */
export async function tellzmRequest(
  this: Context,
  options: Pick<IHttpRequestOptions, "method" | "body" | "headers"> & { path: string },
): Promise<unknown> {
  const { path, ...rest } = options;
  const credential = await this.getCredentials("tellzmOAuth2Api");
  const send = async (): Promise<unknown> =>
    await this.helpers.httpRequestWithAuthentication.call(this, "tellzmOAuth2Api", {
      ...rest,
      url: requestUrl(this.getNode(), credential, path),
      json: true,
      // A redirect would take the sign-in along to another address.
      disableFollowRedirect: true,
    });

  try {
    return await send();
  } catch (error) {
    const status = statusOf(error);
    if (status === "401") {
      throw new NodeOperationError(
        this.getNode(),
        "TellZM does not accept this sign-in any more. Open the credential and sign in again.",
      );
    }
    if (status !== "429" && status !== "503") throw new NodeApiError(this.getNode(), error as JsonObject);
    await sleep(secondsToWait(error) * 1000);
    try {
      return await send();
    } catch (secondError) {
      throw new NodeApiError(this.getNode(), secondError as JsonObject);
    }
  }
}

type RequestError = {
  httpCode?: string | null;
  response?: { status?: number; headers?: IDataObject };
  cause?: { response?: { status?: number; headers?: IDataObject } };
};

function statusOf(error: unknown): string | undefined {
  const { httpCode, response, cause } = error as RequestError;
  const status = httpCode ?? response?.status ?? cause?.response?.status;
  return status === undefined ? undefined : String(status);
}

function secondsToWait(error: unknown): number {
  const { response, cause } = error as RequestError;
  const seconds = Number((response ?? cause?.response)?.headers?.["retry-after"]);
  return seconds > 0 ? Math.min(seconds, LONGEST_WAIT_SECONDS) : 5;
}
