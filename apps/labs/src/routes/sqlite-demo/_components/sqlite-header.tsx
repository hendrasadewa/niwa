import { Link } from "react-router";
import { Badge, Button, ColorSchemeToggle } from "@niwa/ui/components";
import { BackLink, ToolHeader } from "@niwa/ui/templates";
import type { SqliteDatabaseMeta } from "../../../features/sqlite/types";

interface SqliteHeaderProps {
  status: "initializing" | "ready" | "error";
  meta: SqliteDatabaseMeta | null;
  isExecuting: boolean;
  onRefreshSchema: () => void;
  onResetDatabase: () => void;
}

export function SqliteHeader({
  status,
  meta,
  isExecuting,
  onRefreshSchema,
  onResetDatabase,
}: SqliteHeaderProps) {
  const isDisabled = status !== "ready" || isExecuting;

  return (
    <ToolHeader
      backLink={
        <BackLink asChild>
          <Link to="/">
            <span aria-hidden="true">←</span>
            <span>Labs</span>
          </Link>
        </BackLink>
      }
      title="SQLite WASM Client"
      badges={
        meta ? (
          <>
            <Badge variant="neutral" mono>
              v{meta.version}
            </Badge>
            <Badge
              variant={meta.storageMode === "opfs" ? "success" : "warning"}
              dot
              title={
                meta.storageMode === "opfs"
                  ? `Persisted in Origin Private File System (${meta.filename})`
                  : "Running in transient memory storage (OPFS unavailable)"
              }
            >
              {meta.storageMode === "opfs" ? "OPFS Persistent" : "In-Memory"}
            </Badge>
          </>
        ) : undefined
      }
      actions={
        <>
          <ColorSchemeToggle variant="icon" />
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefreshSchema}
            disabled={isDisabled}
          >
            Refresh Schema
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={onResetDatabase}
            disabled={isDisabled}
          >
            Reset DB
          </Button>
        </>
      }
    />
  );
}
