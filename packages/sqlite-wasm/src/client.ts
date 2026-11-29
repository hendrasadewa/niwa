import type {
  CustomHandlerPayload,
  CustomHandlerResult,
  SqliteBindParams,
  SqliteCustomHandlers,
  SqliteExecResult,
  SqliteInitResult,
  SqliteTableSchema,
  SqliteWorkerRequest,
  SqliteWorkerResponse,
} from "./types";

type DistributiveOmit<T, K extends keyof T> = T extends unknown
  ? Omit<T, K>
  : never;

interface PendingRequest {
  resolve: (response: SqliteWorkerResponse) => void;
  reject: (error: Error) => void;
}

export interface SqliteWorkerClient<
  THandlers extends SqliteCustomHandlers = Record<string, never>,
> {
  init: () => Promise<SqliteInitResult>;
  exec: (sql: string, bind?: SqliteBindParams) => Promise<SqliteExecResult>;
  schema: () => Promise<SqliteTableSchema[]>;
  reset: () => Promise<SqliteTableSchema[]>;
  call: <K extends keyof THandlers & string>(
    method: K,
    payload: CustomHandlerPayload<THandlers, K>
  ) => Promise<CustomHandlerResult<THandlers, K>>;
  terminate: () => void;
}

export interface CreateSqliteWorkerClientOptions {
  onError?: (error: Error) => void;
}

/**
 * Creates a typed postMessage RPC client for a SQLite WASM Web Worker created
 * with `createSqliteWorkerRuntime`.
 */
export function createSqliteWorkerClient<
  THandlers extends SqliteCustomHandlers = Record<string, never>,
>(
  workerFactory: () => Worker,
  options?: CreateSqliteWorkerClientOptions
): SqliteWorkerClient<THandlers> {
  const worker = workerFactory();
  const pending = new Map<string, PendingRequest>();
  let terminated = false;

  worker.onmessage = (event: MessageEvent<SqliteWorkerResponse>) => {
    const response = event.data;
    const entry = pending.get(response.id);
    if (!entry) return;
    pending.delete(response.id);

    if (!response.ok) {
      entry.reject(new Error(response.error));
    } else {
      entry.resolve(response);
    }
  };

  worker.onerror = (event) => {
    const error = new Error(
      event.message || "SQLite worker encountered an unexpected error"
    );
    options?.onError?.(error);
    for (const entry of pending.values()) {
      entry.reject(error);
    }
    pending.clear();
  };

  function send(
    payload: DistributiveOmit<SqliteWorkerRequest, "id">
  ): Promise<SqliteWorkerResponse> {
    return new Promise((resolve, reject) => {
      if (terminated) {
        reject(new Error("SQLite worker has been terminated"));
        return;
      }
      const id = crypto.randomUUID();
      pending.set(id, { resolve, reject });
      worker.postMessage({ ...payload, id } as SqliteWorkerRequest);
    });
  }

  return {
    async init() {
      const res = await send({ type: "init" });
      if (res.ok && res.type === "init") {
        return { meta: res.meta, schema: res.schema };
      }
      throw new Error("Unexpected response to init");
    },

    async exec(sql, bind) {
      const res = await send({ type: "exec", sql, bind });
      if (res.ok && res.type === "exec") {
        return { result: res.result, schema: res.schema };
      }
      throw new Error("Unexpected response to exec");
    },

    async schema() {
      const res = await send({ type: "schema" });
      if (res.ok && res.type === "schema") {
        return res.schema;
      }
      throw new Error("Unexpected response to schema");
    },

    async reset() {
      const res = await send({ type: "reset" });
      if (res.ok && res.type === "reset") {
        return res.schema;
      }
      throw new Error("Unexpected response to reset");
    },

    async call(method, payload) {
      const res = await send({ type: "custom", method, payload });
      if (res.ok && res.type === "custom") {
        return res.data as CustomHandlerResult<THandlers, typeof method>;
      }
      throw new Error(`Unexpected response to custom method "${method}"`);
    },

    terminate() {
      if (terminated) return;
      terminated = true;
      worker.terminate();
      const err = new Error("SQLite worker terminated");
      for (const entry of pending.values()) {
        entry.reject(err);
      }
      pending.clear();
    },
  };
}
