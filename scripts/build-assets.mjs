/**
 * Builds/copies browser assets into /public (all generated, git-ignored):
 *  - public/monaco/vs          self-hosted Monaco editor (no CDN dependency)
 *  - public/vendor/sql/        sql.js (SQLite wasm) for the SQL runner
 *  - public/vendor/react-runtime.js  React 19 (dev build, needed for act()) for the React runner
 *  - public/sandbox/runner.html + runner.js  the sandboxed code runner
 *
 * Runs on postinstall, predev and prebuild.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const mod = (p) => join(root, 'node_modules', p);

const PYODIDE_VERSION = '314.0.7';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

function copyDir(from, to, { force = false } = {}) {
  if (!force && existsSync(join(to, '.stamp')) && readFileSync(join(to, '.stamp'), 'utf8') === String(statSync(from).mtimeMs)) {
    return false;
  }
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  writeFileSync(join(to, '.stamp'), String(statSync(from).mtimeMs));
  return true;
}

async function bundleToString(entry, define = {}) {
  const result = await build({
    entryPoints: [join(root, entry)],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    write: false,
    define,
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

const RUNNER_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CodeForge sandbox</title>
<script src="/sandbox/runner.js"></script>
</head>
<body></body>
</html>
`;

async function main() {
  const started = Date.now();

  // Monaco
  if (existsSync(mod('monaco-editor/min/vs'))) {
    const copied = copyDir(mod('monaco-editor/min/vs'), join(pub, 'monaco/vs'));
    if (copied) console.log('[assets] copied monaco-editor/min/vs → public/monaco/vs');
  }

  // sql.js
  mkdirSync(join(pub, 'vendor/sql'), { recursive: true });
  for (const file of ['sql-wasm.js', 'sql-wasm.wasm']) {
    cpSync(mod(`sql.js/dist/${file}`), join(pub, 'vendor/sql', file));
  }

  // React runtime for the sandbox (development build so React.act is available).
  await build({
    stdin: {
      contents:
        "import * as React from 'react'; import * as ReactDOM from 'react-dom'; import * as ReactDOMClient from 'react-dom/client';" +
        'Object.assign(globalThis, { React, ReactDOM, ReactDOMClient });',
      resolveDir: root,
      loader: 'js',
    },
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    define: { 'process.env.NODE_ENV': '"development"' },
    outfile: join(pub, 'vendor/react-runtime.js'),
    logLevel: 'warning',
  });

  // Sandbox runner + inlined worker sources.
  const [jsWorker, pyWorker, sqlWorker] = await Promise.all([
    bundleToString('sandbox/workers/js-worker.ts'),
    bundleToString('sandbox/workers/python-worker.ts', { __PYODIDE_INDEX_URL__: JSON.stringify(PYODIDE_INDEX_URL) }),
    bundleToString('sandbox/workers/sql-worker.ts'),
  ]);
  mkdirSync(join(pub, 'sandbox'), { recursive: true });
  await build({
    entryPoints: [join(root, 'sandbox/runner.ts')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    define: {
      __JS_WORKER_SRC__: JSON.stringify(jsWorker),
      __PY_WORKER_SRC__: JSON.stringify(pyWorker),
      __SQL_WORKER_SRC__: JSON.stringify(sqlWorker),
    },
    outfile: join(pub, 'sandbox/runner.js'),
    logLevel: 'warning',
  });
  writeFileSync(join(pub, 'sandbox/runner.html'), RUNNER_HTML);

  console.log(`[assets] sandbox + vendor assets ready in ${Date.now() - started} ms`);
}

main().catch((error) => {
  console.error('[assets] failed:', error);
  process.exit(1);
});
