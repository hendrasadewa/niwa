import type { BindingSpec, Database, Sqlite3Static } from "@sqlite.org/sqlite-wasm";

export type SqliteCellValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | Uint8Array;

export type SqliteBindParams = BindingSpec;

export interface SqliteColumnInfo {
  cid: number;
  name: string;
  type: string;
  notnull: boolean;
  defaultValue: string | null;
  pk: boolean;
}

export interface SqliteTableSchema {
  name: string;
  type: "table" | "view";
  sql: string;
  columns: SqliteColumnInfo[];
  rowCount: number;
}

export interface SqliteDatabaseMeta {
  version: string;
  storageMode: "opfs" | "memory";
  filename: string;
}

export interface SqliteQueryResult {
  columns: string[];
  rows: SqliteCellValue[][];
  changes: number;
  durationMs: number;
}

export interface SqliteInitResult {
  meta: SqliteDatabaseMeta;
  schema: SqliteTableSchema[];
}

export interface SqliteExecResult {
  result: SqliteQueryResult;
  schema: SqliteTableSchema[];
}

export interface SqliteWorkerContext {
  sqlite3: Sqlite3Static;
  db: Database;
  meta: SqliteDatabaseMeta;
}

export type SqliteCustomHandler<TPayload = unknown, TResult = unknown> = (
  ctx: SqliteWorkerContext,
  payload: TPayload
) => TResult | Promise<TResult>;

export type SqliteCustomHandlers = Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  SqliteCustomHandler<any, any>
>;

export type CustomHandlerPayload<
  THandlers extends SqliteCustomHandlers,
  K extends keyof THandlers,
> = Parameters<THandlers[K]>[1];

export type CustomHandlerResult<
  THandlers extends SqliteCustomHandlers,
  K extends keyof THandlers,
> = Awaited<ReturnType<THandlers[K]>>;

export type SqliteWorkerRequest =
  | { id: string; type: "init" }
  | { id: string; type: "exec"; sql: string; bind?: SqliteBindParams }
  | { id: string; type: "schema" }
  | { id: string; type: "reset" }
  | { id: string; type: "custom"; method: string; payload: unknown };

export type SqliteWorkerResponse =
  | {
      id: string;
      type: "init";
      ok: true;
      meta: SqliteDatabaseMeta;
      schema: SqliteTableSchema[];
    }
  | {
      id: string;
      type: "exec";
      ok: true;
      result: SqliteQueryResult;
      schema: SqliteTableSchema[];
    }
  | {
      id: string;
      type: "schema";
      ok: true;
      schema: SqliteTableSchema[];
    }
  | {
      id: string;
      type: "reset";
      ok: true;
      schema: SqliteTableSchema[];
    }
  | {
      id: string;
      type: "custom";
      method: string;
      ok: true;
      data: unknown;
    }
  | {
      id: string;
      type: SqliteWorkerRequest["type"];
      ok: false;
      error: string;
    };
