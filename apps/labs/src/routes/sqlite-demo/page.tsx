import { WorkbenchShell } from "@niwa/ui/templates";
import {
  QueryEditor,
  QueryResults,
  SchemaSidebar,
  SqliteHeader,
} from "./_components";
import { useSqliteDemo } from "./_hooks";
import SqliteDemoMeta from "./meta";

export default function SqliteDemoPage() {
  const {
    status,
    meta,
    schema,
    lastResult,
    error,
    isExecuting,
    sql,
    setSql,
    expandedTables,
    toggleTable,
    handleRunQuery,
    handleKeyDown,
    handleInspectTable,
    handleLoadSampleSql,
    handleClearSql,
    refreshSchema,
    resetDatabase,
  } = useSqliteDemo();

  return (
    <WorkbenchShell
      mode="split"
      sidebarPosition="left"
      sidebarWidth="290px"
      mainClassName="divide-y divide-border"
      header={
        <>
          <SqliteDemoMeta />
          <SqliteHeader
            status={status}
            meta={meta}
            isExecuting={isExecuting}
            onRefreshSchema={() => void refreshSchema()}
            onResetDatabase={() => void resetDatabase()}
          />
        </>
      }
      sidebar={
        <SchemaSidebar
          status={status}
          schema={schema}
          expandedTables={expandedTables}
          onToggleTable={toggleTable}
          onInspectTable={handleInspectTable}
        />
      }
    >
      <QueryEditor
        sql={sql}
        status={status}
        isExecuting={isExecuting}
        onChangeSql={setSql}
        onKeyDown={handleKeyDown}
        onRunQuery={handleRunQuery}
        onLoadSampleSql={handleLoadSampleSql}
        onClearSql={handleClearSql}
      />

      <QueryResults lastResult={lastResult} error={error} />
    </WorkbenchShell>
  );
}
