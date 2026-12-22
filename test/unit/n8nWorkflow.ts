import { vi } from "vitest";

/** The package's entry file needs an optional module that only n8n itself brings along. */
export class NodeOperationError extends Error {
  constructor(_node: unknown, message: string | Error) {
    super(typeof message === "string" ? message : message.message);
  }
}
export class NodeApiError extends Error {
  constructor(_node: unknown, error: { message?: string }) {
    super(error.message);
  }
}
export const NodeConnectionTypes = { Main: "main" };
export const sleep = vi.fn(async () => undefined);
