import { z } from 'zod';

/**
 * postMessage protocol between the app (parent) and the sandboxed runner iframe
 * served from /sandbox/runner.html with `sandbox="allow-scripts"` (opaque origin).
 *
 * Expected values never enter the sandbox: the runner only reports raw values and the
 * parent compares them, so learner code cannot read hidden expectations.
 */
export type SandboxJobKind = 'js' | 'python' | 'sql' | 'dom' | 'react';

export interface SandboxTest {
  id: string;
  /** js/react/dom: transpiled `const __cf_test = async () => {...}`; python: raw call. */
  code?: string;
  setupSql?: string;
}

export interface SandboxJob {
  kind: SandboxJobKind;
  /** Learner code. Transpiled for js/react; raw for python/sql/dom. */
  userCode: string;
  tests: SandboxTest[];
  timeoutMs: number;
  /** sql */
  schemaSql?: string;
  /** dom: 'html' renders userCode as markup; 'css' applies userCode to fixtureHtml. */
  domMode?: 'html' | 'css';
  fixtureHtml?: string;
}

export interface SandboxPreview {
  kind: 'html' | 'css' | 'react';
  userCode: string;
  fixtureHtml?: string;
  component?: string;
}

export type ParentToSandbox =
  | { type: 'cf:run'; runId: string; job: SandboxJob }
  | { type: 'cf:preview'; preview: SandboxPreview };

export const JsonValueSchema: z.ZodType<unknown> = z.unknown();

export const SandboxTestResultSchema = z.object({
  id: z.string(),
  ok: z.boolean(),
  value: JsonValueSchema.optional(),
  error: z.string().optional(),
  stdout: z.string().optional(),
  durationMs: z.number().optional(),
  timeout: z.boolean().optional(),
  skipped: z.boolean().optional(),
});
export type SandboxTestResult = z.infer<typeof SandboxTestResultSchema>;

export const SandboxToParentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('cf:ready') }),
  z.object({ type: z.literal('cf:status'), runId: z.string(), message: z.string().max(200) }),
  z.object({ type: z.literal('cf:test'), runId: z.string(), result: SandboxTestResultSchema }),
  z.object({ type: z.literal('cf:done'), runId: z.string(), infraError: z.string().max(2000).optional() }),
  z.object({ type: z.literal('cf:preview-error'), message: z.string().max(2000) }),
]);
export type SandboxToParent = z.infer<typeof SandboxToParentSchema>;
