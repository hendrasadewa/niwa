import {
  createSqliteWorkerClient,
  type CreateSqliteWorkerClientOptions,
  type SqliteWorkerClient,
} from "@niwa/sqlite-wasm/client";
import type { WaChatAnalyzerDbHandlers } from "./db.worker";

export type WaChatAnalyzerDbClient =
  SqliteWorkerClient<WaChatAnalyzerDbHandlers>;

export function createWaChatAnalyzerDbClient(
  options?: CreateSqliteWorkerClientOptions
): WaChatAnalyzerDbClient {
  return createSqliteWorkerClient<WaChatAnalyzerDbHandlers>(
    () =>
      new Worker(new URL("./db.worker.ts", import.meta.url), {
        type: "module",
      }),
    options
  );
}
