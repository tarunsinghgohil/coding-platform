'use client';

import { useState } from 'react';
import { Badge, Button, difficultyTone } from '@/components/ui/primitives';
import { InlineMarkdown, Markdown } from '@/components/ui/markdown';
import { formatTopic, getLanguage } from '@/lib/languages';
import type { PublicProblem } from '@/lib/schemas/problem';
import { usePractice } from '@/features/practice/store';
import { SOURCE_MODE_LABEL, VERIFICATION_LABEL } from '@/features/problem-browser/labels';
import { SourceCitations } from './source-citations';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  );
}

function BuiltInHints({ problem }: { problem: PublicProblem }) {
  const [shown, setShown] = useState(0);
  const countHint = usePractice((s) => s.countHint);
  if (problem.hints.length === 0) return null;
  return (
    <Section title="Hints">
      <ol className="grid gap-2">
        {problem.hints.slice(0, shown).map((hint, i) => (
          <li key={i} className="rounded-lg border border-border bg-panel-elevated px-3 py-2 text-[13.5px]">
            <span className="mr-1 font-semibold text-muted">Hint {i + 1}.</span>
            <InlineMarkdown text={hint} />
          </li>
        ))}
      </ol>
      {shown < problem.hints.length ? (
        <Button
          size="sm"
          className="mt-2"
          onClick={() => {
            setShown((s) => s + 1);
            countHint(problem.id);
          }}
        >
          {shown === 0 ? 'Show a hint' : `Show hint ${shown + 1} of ${problem.hints.length}`}
        </Button>
      ) : null}
    </Section>
  );
}

export function ProblemStatement({ problem }: { problem: PublicProblem }) {
  const language = getLanguage(problem.language);
  const [showMistakes, setShowMistakes] = useState(false);
  return (
    <article className="px-5 py-5" aria-labelledby="problem-title">
      <h1 id="problem-title" className="text-[22px] font-semibold leading-tight tracking-tight text-text sm:text-[24px]">
        {problem.title}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
        <Badge tone={difficultyTone(problem.difficulty)}>{problem.difficulty[0]?.toUpperCase() + problem.difficulty.slice(1)}</Badge>
        <span>{language?.name ?? problem.language}</span>
        <span aria-hidden="true">·</span>
        <span>{problem.topics.slice(0, 3).map(formatTopic).join(', ')}</span>
        <span aria-hidden="true">·</span>
        <span>~{problem.estimatedMinutes} min</span>
        <Badge title={VERIFICATION_LABEL[problem.verification].help}>
          {SOURCE_MODE_LABEL[problem.sourceMode]} · {VERIFICATION_LABEL[problem.verification].label}
        </Badge>
      </div>

      <Markdown source={problem.statement} className="mt-5" />

      {problem.objectives.length ? (
        <Section title="You will practise">
          <ul className="list-disc space-y-1 pl-5 text-[14px]">
            {problem.objectives.map((o) => (
              <li key={o}>
                <InlineMarkdown text={o} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {problem.inputOutput ? (
        <Section title="Input / output">
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-bg px-3 py-2 font-mono text-[12.5px] scrollbar-thin">{problem.inputOutput}</pre>
        </Section>
      ) : null}

      <Section title="Examples">
        <div className="grid gap-3">
          {problem.examples.map((ex, i) => (
            <div key={i} className="rounded-lg border border-border bg-panel-elevated p-3">
              <p className="mb-1 text-[12.5px] font-semibold text-muted">Example {i + 1}</p>
              <dl className="grid gap-1 font-mono text-[12.5px]">
                <div className="grid grid-cols-[64px_minmax(0,1fr)] gap-2">
                  <dt className="text-faint">Input</dt>
                  <dd className="whitespace-pre-wrap break-words text-text">{ex.input}</dd>
                </div>
                <div className="grid grid-cols-[64px_minmax(0,1fr)] gap-2">
                  <dt className="text-faint">Output</dt>
                  <dd className="whitespace-pre-wrap break-words text-text">{ex.output}</dd>
                </div>
              </dl>
              {ex.explanation ? (
                <p className="mt-2 text-[13px] text-muted">
                  <InlineMarkdown text={ex.explanation} />
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </Section>

      {problem.constraints.length ? (
        <Section title="Constraints">
          <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
            {problem.constraints.map((c) => (
              <li key={c}>
                <InlineMarkdown text={c} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <BuiltInHints problem={problem} />

      {problem.commonMistakes.length ? (
        <Section title="Common mistakes">
          {showMistakes ? (
            <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
              {problem.commonMistakes.map((m) => (
                <li key={m}>
                  <InlineMarkdown text={m} />
                </li>
              ))}
            </ul>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setShowMistakes(true)}>
              Reveal common mistakes
            </Button>
          )}
        </Section>
      ) : null}

      <SourceCitations citations={problem.citations} />
    </article>
  );
}
