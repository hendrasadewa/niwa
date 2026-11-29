import { createSqliteWorkerRuntime } from "@niwa/sqlite-wasm/worker";

createSqliteWorkerRuntime({
  filename: "/niwa-labs.sqlite3",
});
