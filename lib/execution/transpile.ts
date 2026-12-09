import { transform, type Transform } from 'sucrase';

export type TranspileTarget = 'browser' | 'node-legacy';

export class TranspileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CompileError';
  }
}

function transformsFor(language: string, withImports: boolean): Transform[] {
  const list: Transform[] = [];
  if (language === 'typescript' || language === 'react') list.push('typescript');
  if (language === 'react') list.push('jsx');
  if (withImports) list.push('imports');
  return list;
}

function run(code: string, transforms: Transform[], target: TranspileTarget): string {
  try {
    return transform(code, {
      transforms,
      jsxRuntime: 'classic',
      production: true,
      // Modern browsers support optional chaining etc.; Judge0's Node.js may not.
      disableESTransforms: target === 'browser',
    }).code;
  } catch (error) {
    throw new TranspileError(error instanceof Error ? error.message : String(error));
  }
}

/** Strip types / JSX and convert ES module syntax to the CommonJS shim used by the harness. */
export function transpileUserCode(code: string, language: string, target: TranspileTarget = 'browser'): string {
  return run(code, transformsFor(language, true), target);
}

/**
 * Wrap a test `call` as `const __cf_test = async () => { ... }` and transpile it.
 * If the call parses as a single expression its value is returned; otherwise it is
 * used as a function body (which should contain `return`).
 */
export function transpileTestCall(call: string, language: string, target: TranspileTarget = 'browser'): string {
  const trimmed = call.trim();
  const transforms = transformsFor(language, false);
  const asExpression = trimmed.replace(/;+\s*$/, '');
  if (asExpression) {
    try {
      return run(`const __cf_test = async () => {\nreturn (\n${asExpression}\n);\n};`, transforms, target);
    } catch {
      // Not a single expression — fall through to function-body form.
    }
  }
  return run(`const __cf_test = async () => {\n${trimmed}\n};`, transforms, target);
}
