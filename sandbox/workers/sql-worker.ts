/**
 * SQLite (sql.js) worker. Every test gets a fresh in-memory database:
 * schemaSql → test setupSql → learner query; the rows of the last statement are returned.
 */
import { toJsonValue } from '../../lib/execution/compare';

interface SqlDatabase {
  exec(sql: string): Array<{ columns: string[]; values: unknown[][] }>;
  close(): void;
}
interface SqlStatic {
  Database: new () => SqlDatabase;
}
interface WorkerScope {
  postMessage(message: unknown): void;
  importScripts(...urls: string[]): void;
  initSqlJs(options: { locateFile: (file: string) => string }): Promise<SqlStatic>;
  onmessage: ((event: MessageEvent<{ base: string; schemaSql: string; setupSql?: string; query: string }>) => void) | null;
}
const scope = self as unknown as WorkerScope;

let sql: Promise<SqlStatic> | undefined;

scope.onmessage = async (event) => {
  const { base, schemaSql, setupSql, query } = event.data;
  const started = performance.now();
  try {
    if (!sql) {
      scope.importScripts(`${base}sql-wasm.js`);
      sql = scope.initSqlJs({ locateFile: (file) => `${base}${file}` });
    }
    const SQL = await sql;
    const db = new SQL.Database();
    try {
      db.exec(schemaSql);
      if (setupSql) db.exec(setupSql);
      const results = db.exec(query);
      const last = results.at(-1);
      const header = last ? last.columns.join(' | ') : '(no rows)';
      scope.postMessage({
        ok: true,
        value: toJsonValue(last ? last.values : []),
        stdout: `columns: ${header}`,
        durationMs: performance.now() - started,
      });
    } finally {
      db.close();
    }
  } catch (error) {
    scope.postMessage({
      ok: false,
      error: `SQL error: ${error instanceof Error ? error.message : String(error)}`,
      durationMs: performance.now() - started,
    });
  }
};
