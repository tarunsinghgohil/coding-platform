'use client';

import {
  SandboxToParentSchema,
  type ParentToSandbox,
  type SandboxJob,
  type SandboxTestResult,
} from '@/lib/execution/sandbox-protocol';

/**
 * Parent side of the sandbox protocol. The runner page is embedded with
 * `sandbox="allow-scripts"` (no allow-same-origin → opaque origin), optionally from a
 * separate origin (NEXT_PUBLIC_SANDBOX_ORIGIN). Messages are accepted only from that
 * iframe's window and validated with Zod.
 */
const SANDBOX_ORIGIN = process.env.NEXT_PUBLIC_SANDBOX_ORIGIN ?? '';
export const SANDBOX_URL = `${SANDBOX_ORIGIN}/sandbox/runner.html`;
const READY_TIMEOUT_MS = 15_000;

export interface RunHooks {
  onStatus?: (message: string) => void;
  onResult?: (result: SandboxTestResult) => void;
}

export class SandboxRunner {
  private iframe?: HTMLIFrameElement;
  private ready?: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();

  private create(): Promise<void> {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    iframe.title = 'Code runner sandbox';
    iframe.src = SANDBOX_URL;
    // Laid out (so DOM/CSS tests get real geometry) but invisible and off-screen.
    Object.assign(iframe.style, {
      position: 'fixed',
      left: '-20000px',
      top: '0',
      width: '1024px',
      height: '768px',
      border: '0',
      opacity: '0',
      pointerEvents: 'none',
    });
    this.iframe = iframe;
    const ready = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        window.removeEventListener('message', onMessage);
        reject(new Error('The code runner did not start. Reload the page and try again.'));
      }, READY_TIMEOUT_MS);
      const onMessage = (event: MessageEvent) => {
        if (event.source !== iframe.contentWindow) return;
        const parsed = SandboxToParentSchema.safeParse(event.data);
        if (parsed.success && parsed.data.type === 'cf:ready') {
          clearTimeout(timer);
          window.removeEventListener('message', onMessage);
          resolve();
        }
      };
      window.addEventListener('message', onMessage);
    });
    document.body.appendChild(iframe);
    return ready;
  }

  private ensure(): Promise<void> {
    if (!this.iframe || !this.ready) this.ready = this.create();
    return this.ready;
  }

  destroy() {
    this.iframe?.remove();
    this.iframe = undefined;
    this.ready = undefined;
  }

  run(job: SandboxJob, hooks: RunHooks = {}, loadAllowanceMs = 5_000): Promise<{ results: SandboxTestResult[]; infraError?: string }> {
    const task = this.queue.then(() => this.runNow(job, hooks, loadAllowanceMs));
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async runNow(job: SandboxJob, hooks: RunHooks, loadAllowanceMs: number) {
    try {
      await this.ensure();
    } catch (error) {
      this.destroy();
      return { results: [], infraError: error instanceof Error ? error.message : 'Runner failed to start' };
    }
    const iframe = this.iframe as HTMLIFrameElement;
    const runId = crypto.randomUUID();
    const results: SandboxTestResult[] = [];

    return new Promise<{ results: SandboxTestResult[]; infraError?: string }>((resolve) => {
      const budget = loadAllowanceMs + job.tests.length * (job.timeoutMs + 750);
      let watchdog = setTimeout(onWatchdog, budget);

      function finish(infraError?: string) {
        clearTimeout(watchdog);
        window.removeEventListener('message', onMessage);
        resolve({ results, infraError });
      }
      const destroy = () => this.destroy();
      function onWatchdog() {
        // The runner is unresponsive (e.g. a synchronous infinite loop in DOM/React code): kill it.
        destroy();
        const done = new Set(results.map((r) => r.id));
        for (const t of job.tests) {
          if (!done.has(t.id)) {
            results.push({ id: t.id, ok: false, timeout: true, error: 'The runner stopped responding (infinite loop?) and was restarted.' });
          }
        }
        finish();
      }
      function onMessage(event: MessageEvent) {
        if (event.source !== iframe.contentWindow) return;
        const parsed = SandboxToParentSchema.safeParse(event.data);
        if (!parsed.success) return;
        const msg = parsed.data;
        if (!('runId' in msg) || msg.runId !== runId) return;
        if (msg.type === 'cf:status') {
          hooks.onStatus?.(msg.message);
          clearTimeout(watchdog);
          watchdog = setTimeout(onWatchdog, budget + 90_000);
        } else if (msg.type === 'cf:test') {
          results.push(msg.result);
          hooks.onResult?.(msg.result);
        } else if (msg.type === 'cf:done') {
          finish(msg.infraError);
        }
      }
      window.addEventListener('message', onMessage);
      const message: ParentToSandbox = { type: 'cf:run', runId, job };
      iframe.contentWindow?.postMessage(message, '*');
    });
  }
}

let shared: SandboxRunner | undefined;

/** Long-lived runner for worker-based languages (JS/TS, Python, SQL). */
export function sharedRunner(): SandboxRunner {
  shared ??= new SandboxRunner();
  return shared;
}
