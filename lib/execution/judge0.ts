import 'server-only';
import { getLanguage } from '@/lib/languages';
import type { Evaluation, TestCase } from '@/lib/schemas/problem';
import { serverEnv } from '@/lib/server/env';
import { AppError } from '@/lib/security/errors';
import { logger } from '@/lib/security/logger';
import { toJsonValue } from './compare';
import { buildNodeProgram, buildPythonProgram, RESULT_MARKER } from './harness';
import type { RawTestOutcome } from './judge';
import { TranspileError, transpileTestCall, transpileUserCode } from './transpile';

/**
 * Judge0 adapter (docs/07-CODE-EXECUTION.md, Tier C). Untrusted code runs on the
 * external Judge0 service with CPU/memory/output limits and networking disabled —
 * never inside this server process.
 */
const STATUS_ACCEPTED = 3;
const STATUS_WRONG = 4;
const STATUS_TLE = 5;
const STATUS_COMPILE = 6;
const CONCURRENCY = 4;

interface Judge0Response {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  status: { id: number; description: string };
  time: string | null;
}

export function judge0Configured(): boolean {
  return Boolean(serverEnv().JUDGE0_BASE_URL);
}

/** Languages whose tests Judge0 can evaluate with our harnesses. */
export function judge0Supports(language: string, evaluation: Evaluation): boolean {
  const def = getLanguage(language);
  if (!def?.judge0Id) return false;
  if (evaluation.kind === 'stdio') return true;
  return evaluation.kind === 'function' && ['javascript', 'typescript', 'python'].includes(language);
}

function headers(): Record<string, string> {
  const env = serverEnv();
  const h: Record<string, string> = { 'content-type': 'application/json' };
  if (env.JUDGE0_API_KEY) {
    if (env.JUDGE0_RAPIDAPI_HOST) {
      h['x-rapidapi-key'] = env.JUDGE0_API_KEY;
      h['x-rapidapi-host'] = env.JUDGE0_RAPIDAPI_HOST;
    } else {
      h[env.JUDGE0_AUTH_HEADER ?? 'X-Auth-Token'] = env.JUDGE0_API_KEY;
    }
  }
  return h;
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const unb64 = (s: string | null) => (s ? Buffer.from(s, 'base64').toString('utf8') : '');

async function submit(sourceCode: string, languageId: number, stdin: string, timeoutMs: number, memoryMb: number): Promise<Judge0Response> {
  const env = serverEnv();
  if (!env.JUDGE0_BASE_URL) throw new AppError('EXECUTION_UNAVAILABLE', 'Remote execution is not configured.');
  const url = new URL('submissions?base64_encoded=true&wait=true', env.JUDGE0_BASE_URL.endsWith('/') ? env.JUDGE0_BASE_URL : `${env.JUDGE0_BASE_URL}/`);
  const seconds = Math.max(1, timeoutMs / 1000);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: headers(),
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs + 20_000),
      body: JSON.stringify({
        source_code: b64(sourceCode),
        language_id: languageId,
        stdin: b64(stdin),
        cpu_time_limit: seconds,
        wall_time_limit: seconds * 2,
        memory_limit: memoryMb * 1024,
        max_file_size: 1024,
        enable_network: false,
      }),
    });
  } catch (error) {
    logger.warn('judge0.unreachable', { error: error instanceof Error ? error.name : 'unknown' });
    throw new AppError('EXECUTION_FAILED', 'The execution service is unreachable.', { retryable: true });
  }
  if (!response.ok) {
    logger.warn('judge0.http_error', { status: response.status });
    throw new AppError('EXECUTION_FAILED', `The execution service returned HTTP ${response.status}.`);
  }
  return (await response.json()) as Judge0Response;
}

function programFor(language: string, code: string, test: TestCase, evaluation: Evaluation): { source: string; stdin: string; languageId: number } {
  const def = getLanguage(language);
  if (!def?.judge0Id) throw new AppError('EXECUTION_UNAVAILABLE', `No remote runner for ${language}.`);
  if (evaluation.kind === 'stdio') return { source: code, stdin: test.stdin ?? '', languageId: def.judge0Id };
  if (language === 'python') return { source: buildPythonProgram(code, test.call ?? ''), stdin: '', languageId: def.judge0Id };
  const user = transpileUserCode(code, language, 'node-legacy');
  const testDecl = transpileTestCall(test.call ?? '', language, 'node-legacy');
  return { source: buildNodeProgram(user, testDecl, toJsonValue.toString()), stdin: '', languageId: def.judge0Id };
}

function toOutcome(res: Judge0Response, evaluation: Evaluation): RawTestOutcome {
  const stdout = unb64(res.stdout);
  const stderr = unb64(res.stderr);
  const time = res.time ? Number(res.time) * 1000 : undefined;
  if (res.status.id === STATUS_TLE) return { ok: false, timeout: true, error: 'Time limit exceeded', durationMs: time };
  if (res.status.id === STATUS_COMPILE) {
    return { ok: false, compileError: true, error: `Compilation error: ${unb64(res.compile_output).slice(0, 4000)}` };
  }
  if (evaluation.kind === 'stdio') {
    if (res.status.id === STATUS_ACCEPTED || res.status.id === STATUS_WRONG) {
      return { ok: true, output: stdout, stdout: stderr || undefined, durationMs: time };
    }
    return { ok: false, error: `${res.status.description}${stderr ? `: ${stderr.slice(0, 2000)}` : ''}`, durationMs: time };
  }
  const line = stdout.split('\n').find((l) => l.startsWith(RESULT_MARKER));
  if (!line) {
    return { ok: false, error: `${res.status.description}${stderr ? `: ${stderr.slice(0, 2000)}` : ''}`, stdout, durationMs: time };
  }
  try {
    const parsed = JSON.parse(line.slice(RESULT_MARKER.length)) as { ok: boolean; value?: unknown; error?: string; stdout?: string };
    return { ok: parsed.ok, value: parsed.value, error: parsed.error, stdout: parsed.stdout, durationMs: time };
  } catch {
    return { ok: false, error: 'Could not parse runner output', durationMs: time };
  }
}

export async function runTestsOnJudge0(input: {
  language: string;
  code: string;
  tests: TestCase[];
  evaluation: Evaluation;
  timeoutMs?: number;
  memoryMb?: number;
}): Promise<RawTestOutcome[]> {
  const { language, code, tests, evaluation } = input;
  const timeoutMs = input.timeoutMs ?? 3_000;
  const memoryMb = input.memoryMb ?? 128;
  let programs: Array<{ source: string; stdin: string; languageId: number }>;
  try {
    programs = tests.map((t) => programFor(language, code, t, evaluation));
  } catch (error) {
    if (error instanceof TranspileError) return tests.map(() => ({ ok: false, compileError: true, error: `Compile error: ${error.message}` }));
    throw error;
  }
  const results: RawTestOutcome[] = new Array(tests.length);
  let next = 0;
  async function worker() {
    while (next < programs.length) {
      const index = next++;
      const program = programs[index]!;
      const res = await submit(program.source, program.languageId, program.stdin, timeoutMs, memoryMb);
      results[index] = toOutcome(res, evaluation);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, programs.length) }, worker));
  return results;
}
