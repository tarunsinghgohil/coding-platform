'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert } from '@/components/ui/primitives';
import { SandboxToParentSchema, type ParentToSandbox, type SandboxPreview } from '@/lib/execution/sandbox-protocol';
import { SANDBOX_URL } from '@/lib/client/sandbox';
import type { PublicProblem } from '@/lib/schemas/problem';

async function buildPreview(problem: PublicProblem, code: string): Promise<SandboxPreview> {
  if (problem.evaluation.kind === 'react') {
    const { transpileUserCode } = await import('@/lib/execution/transpile');
    return { kind: 'react', userCode: transpileUserCode(code, 'react'), component: problem.evaluation.component };
  }
  if (problem.evaluation.kind === 'dom' && problem.language === 'css') {
    return { kind: 'css', userCode: code, fixtureHtml: problem.evaluation.fixtureHtml };
  }
  return { kind: 'html', userCode: code };
}

/**
 * Live preview for HTML / CSS / React problems, rendered by the sandboxed runner page
 * (opaque origin, no access to the app). Updates are debounced.
 */
export function PreviewFrame({ problem, code }: { problem: PublicProblem; code: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      const parsed = SandboxToParentSchema.safeParse(event.data);
      if (!parsed.success) return;
      if (parsed.data.type === 'cf:ready') setReady(true);
      if (parsed.data.type === 'cf:preview-error') setError(parsed.data.message);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      buildPreview(problem, code).then(
        (preview) => {
          setError(null);
          const message: ParentToSandbox = { type: 'cf:preview', preview };
          frameRef.current?.contentWindow?.postMessage(message, '*');
        },
        (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [code, ready, problem]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {error ? (
        <div className="p-2">
          <Alert tone="danger">
            <pre className="whitespace-pre-wrap font-mono text-[12px]">{error}</pre>
          </Alert>
        </div>
      ) : null}
      <iframe ref={frameRef} title="Live preview" src={SANDBOX_URL} sandbox="allow-scripts" className="min-h-0 w-full flex-1 bg-white" />
    </div>
  );
}
