import { useCallback, useEffect, useRef, useState } from "react";
import {
  createSqliteWorkerClient,
  type SqliteWorkerClient,
} from "@niwa/sqlite-wasm/client";
import type {
  SqliteDatabaseMeta,
  SqliteQueryResult,
  SqliteTableSchema,
} from "./types";

export function useSqlite() {
  const clientRef = useRef<SqliteWorkerClient | null>(null);

  const [status, setStatus] = useState<"initializing" | "ready" | "error">(
    "initializing"
  );
  const [meta, setMeta] = useState<SqliteDatabaseMeta | null>(null);
  const [schema, setSchema] = useState<SqliteTableSchema[]>([]);
  const [lastResult, setLastResult] = useState<SqliteQueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const client = createSqliteWorkerClient(
      () =>
        new Worker(new URL("./sqlite.worker.ts", import.meta.url), {
          type: "module",
        }),
      {
        onError: (err) => {
          if (cancelled) return;
          setStatus("error");
          setError(err.message);
        },
      }
    );
    clientRef.current = client;

    client
      .init()
      .then((res) => {
        if (cancelled) return;
        setMeta(res.meta);
        setSchema(res.schema);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : String(err));
      });

    return () => {
      cancelled = true;
      client.terminate();
      clientRef.current = null;
    };
  }, []);

  const executeQuery = useCallback(
    async (sql: string): Promise<SqliteQueryResult | null> => {
      if (!sql.trim()) return null;
      const client = clientRef.current;
      if (!client) return null;

      setIsExecuting(true);
      setError(null);
      try {
        const res = await client.exec(sql);
        setLastResult(res.result);
        setSchema(res.schema);
        return res.result;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        return null;
      } finally {
        setIsExecuting(false);
      }
    },
    []
  );

  const refreshSchema = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;
    try {
      const nextSchema = await client.schema();
      setSchema(nextSchema);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    }
  }, []);

  const resetDatabase = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;
    setIsExecuting(true);
    setError(null);
    try {
      const nextSchema = await client.reset();
      setSchema(nextSchema);
      setLastResult(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
    } finally {
      setIsExecuting(false);
    }
  }, []);

  return {
    status,
    meta,
    schema,
    lastResult,
    error,
    isExecuting,
    executeQuery,
    refreshSchema,
    resetDatabase,
  };
}
