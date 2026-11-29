import sqlite3InitModule, {
  type Database,
  type Sqlite3Static,
  type SqlValue,
} from "@sqlite.org/sqlite-wasm";
import type {
  SqliteBindParams,
  SqliteCellValue,
  SqliteColumnInfo,
  SqliteCustomHandlers,
  SqliteDatabaseMeta,
  SqliteQueryResult,
  SqliteTableSchema,
  SqliteWorkerContext,
  SqliteWorkerRequest,
  SqliteWorkerResponse,
} from "./types";

interface WorkerScopeLike {
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<SqliteWorkerRequest>) => void
  ): void;
  postMessage(message: SqliteWorkerResponse): void;
}

export type { SqliteWorkerContext };

export interface OpenSqliteOptions {
  /** OPFS or in-memory filename, e.g. "/niwa-labs.sqlite3" */
  filename: string;
  /** Enable PRAGMA foreign_keys = ON immediately after opening (default: false) */
  foreignKeys?: boolean;
}

export interface SqliteWorkerRuntimeOptions<
  THandlers extends SqliteCustomHandlers = Record<string, never>,
> extends OpenSqliteOptions {
  /** Optional lifecycle hook executed once right after the DB opens (e.g. create tables / migrations) */
  onInit?: (ctx: SqliteWorkerContext) => void | Promise<void>;
  /** Custom worker-local RPC handlers executed directly against the SQLite DB instance */
  handlers?: THandlers;
}

export function quoteIdentifier(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

export function normalizeCellValue(val: SqlValue): SqliteCellValue {
  if (val instanceof Int8Array) {
    return new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
  }
  if (val instanceof ArrayBuffer) {
    return new Uint8Array(val);
  }
  return val;
}

export function openSqliteDatabase(
  sqlite3: Sqlite3Static,
  options: OpenSqliteOptions
): { db: Database; meta: SqliteDatabaseMeta } {
  const hasOpfs = "opfs" in sqlite3 && Boolean(sqlite3.oo1.OpfsDb);
  const db = hasOpfs
    ? new sqlite3.oo1.OpfsDb(options.filename)
    : new sqlite3.oo1.DB(options.filename, "ct");

  if (options.foreignKeys) {
    db.exec("PRAGMA foreign_keys = ON;");
  }

  return {
    db,
    meta: {
      version: sqlite3.version.libVersion,
      storageMode: hasOpfs ? "opfs" : "memory",
      filename: db.filename,
    },
  };
}

export function readSchema(db: Database): SqliteTableSchema[] {
  const objects = db.selectObjects(
    `SELECT name, type, sql
     FROM sqlite_schema
     WHERE type IN ('table', 'view')
       AND name NOT LIKE 'sqlite_%'
     ORDER BY type DESC, name ASC;`
  );

  return objects.map((obj) => {
    const name = String(obj.name ?? "");
    const type = obj.type === "view" ? "view" : "table";
    const sql = String(obj.sql ?? "");
    const quotedName = quoteIdentifier(name);

    const pragmaRows = db.selectObjects(`PRAGMA table_info(${quotedName});`);
    const columns: SqliteColumnInfo[] = pragmaRows.map((col) => ({
      cid: Number(col.cid ?? 0),
      name: String(col.name ?? ""),
      type: String(col.type || "ANY"),
      notnull: Boolean(col.notnull),
      defaultValue:
        col.dflt_value === null || col.dflt_value === undefined
          ? null
          : String(col.dflt_value),
      pk: Number(col.pk ?? 0) > 0,
    }));

    let rowCount: number;
    try {
      const countVal = db.selectValue(
        `SELECT COUNT(*) FROM ${quotedName};`
      );
      rowCount = Number(countVal ?? 0);
    } catch {
      rowCount = 0;
    }

    return {
      name,
      type,
      sql,
      columns,
      rowCount,
    };
  });
}

export function executeSql(
  db: Database,
  sql: string,
  bind?: SqliteBindParams
): SqliteQueryResult {
  const start = performance.now();
  const columnNames: string[] = [];
  const rawRows: SqlValue[][] = [];

  db.exec({
    sql,
    bind,
    columnNames,
    resultRows: rawRows,
    rowMode: "array",
  });

  const durationMs = Math.round((performance.now() - start) * 100) / 100;
  const changes = Number(db.changes(false));
  const rows: SqliteCellValue[][] = rawRows.map((row) =>
    row.map(normalizeCellValue)
  );

  return {
    columns: columnNames,
    rows,
    changes,
    durationMs,
  };
}

export function resetUserTables(db: Database): void {
  const objects = db.selectObjects(
    `SELECT name, type
     FROM sqlite_schema
     WHERE type IN ('table', 'view')
       AND name NOT LIKE 'sqlite_%';`
  );

  db.exec("PRAGMA foreign_keys = OFF;");
  try {
    db.transaction((txDb) => {
      for (const obj of objects) {
        const name = String(obj.name ?? "");
        const kind = obj.type === "view" ? "VIEW" : "TABLE";
        txDb.exec(`DROP ${kind} IF EXISTS ${quoteIdentifier(name)};`);
      }
    });
  } finally {
    db.exec("PRAGMA foreign_keys = ON;");
  }
}

/**
 * Registers a sequential SQLite WASM message-handling loop on the current Web Worker scope.
 * Built-in commands (`init`, `exec`, `schema`, `reset`) are always available alongside any
 * domain-specific `handlers` passed in options.
 */
export function createSqliteWorkerRuntime<
  THandlers extends SqliteCustomHandlers = Record<string, never>,
>(options: SqliteWorkerRuntimeOptions<THandlers>): void {
  const scope = globalThis as unknown as WorkerScopeLike;

  let ctx: SqliteWorkerContext | null = null;
  let initialized = false;
  let queue = Promise.resolve();

  async function ensureInitialized(): Promise<SqliteWorkerContext> {
    if (!ctx) {
      const sqlite3 = await sqlite3InitModule();
      const { db, meta } = openSqliteDatabase(sqlite3, options);
      ctx = { sqlite3, db, meta };
    }
    if (!initialized) {
      await options.onInit?.(ctx);
      initialized = true;
    }
    return ctx;
  }

  scope.addEventListener("message", (event: MessageEvent<SqliteWorkerRequest>) => {
    const request = event.data;

    queue = queue.then(async () => {
      try {
        const currentCtx = await ensureInitialized();

        switch (request.type) {
          case "init": {
            const schema = readSchema(currentCtx.db);
            scope.postMessage({
              id: request.id,
              type: "init",
              ok: true,
              meta: currentCtx.meta,
              schema,
            });
            break;
          }
          case "exec": {
            const result = executeSql(currentCtx.db, request.sql, request.bind);
            const schema = readSchema(currentCtx.db);
            scope.postMessage({
              id: request.id,
              type: "exec",
              ok: true,
              result,
              schema,
            });
            break;
          }
          case "schema": {
            const schema = readSchema(currentCtx.db);
            scope.postMessage({
              id: request.id,
              type: "schema",
              ok: true,
              schema,
            });
            break;
          }
          case "reset": {
            resetUserTables(currentCtx.db);
            initialized = false;
            await options.onInit?.(currentCtx);
            initialized = true;
            const schema = readSchema(currentCtx.db);
            scope.postMessage({
              id: request.id,
              type: "reset",
              ok: true,
              schema,
            });
            break;
          }
          case "custom": {
            const handler = options.handlers?.[request.method];
            if (!handler) {
              throw new Error(`Unknown SQLite worker method: "${request.method}"`);
            }
            const data = await handler(currentCtx, request.payload);
            scope.postMessage({
              id: request.id,
              type: "custom",
              method: request.method,
              ok: true,
              data,
            });
            break;
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown SQLite worker error";
        scope.postMessage({
          id: request.id,
          type: request.type,
          ok: false,
          error: message,
        });
      }
    });
  });
}
