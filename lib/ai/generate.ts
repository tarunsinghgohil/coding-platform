import 'server-only';
import { getLanguage, type LanguageDefinition } from '@/lib/languages';
import { selectBuiltin } from '@/lib/problems/builtin';
import { dedupeByTitle } from '@/lib/problems/dedupe';
import { normalizeGeneratedProblem } from '@/lib/problems/normalize';
import { toPublicProblem } from '@/lib/problems/publish';
import { looksLikeNamedProblem } from '@/lib/problems/quality';
import { verifyProblem } from '@/lib/problems/verify';
import type { ParsedGenerateRequest, ProviderRequest, ResearchSummary } from '@/lib/schemas/api';
import type { Citation, Difficulty, ParsedAuthoredProblem, PublicProblem, SourceMode } from '@/lib/schemas/problem';
import { AppError, isAppError } from '@/lib/security/errors';
import { logger } from '@/lib/security/logger';
import { judge0Configured } from '@/lib/execution/judge0';
import { extractJson } from './json';
import { AUTHOR_SYSTEM, authorPrompt, planSlots, repairPrompt, RESEARCH_SYSTEM, researchPrompt, type ProblemSlot } from './prompts';
import { resolveProvider, type ResolvedProvider } from './registry';
import { selectResearchDomains } from './source-domains';

/** Proprietary problem databases are never used as research sources. */
const ALWAYS_BLOCKED_DOMAINS = ['leetcode.com', 'leetcode.cn', 'hackerrank.com'];

const BATCH_SIZE = 2;
const CONCURRENCY = 4;
const TOKENS_PER_PROBLEM = 9_000;
const AUTHOR_TIMEOUT_MS = 200_000;
const RESEARCH_TIMEOUT_MS = 90_000;
const TOP_UP_DEADLINE_MS = 140_000;
const MIN_SOURCES_FOR_GROUNDING = 2;

export interface GenerationOutcome {
  problems: PublicProblem[];
  sourceModeUsed: SourceMode;
  providerUsed?: { id: string; model: string };
  warnings: string[];
  research?: ResearchSummary;
}

type AddSecret = (s: string | undefined) => void;

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isAppError(error) && error.retryable) return fn();
    throw error;
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i] as T);
      }
    }),
  );
  return results;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function builtinOutcome(req: ParsedGenerateRequest, warnings: string[]): GenerationOutcome {
  const { problems, exactMatches } = selectBuiltin({
    language: req.language,
    topic: req.topic,
    difficulty: req.difficulty,
    count: req.count,
    excludeIds: req.excludeIds,
  });
  if (problems.length === 0) {
    throw new AppError('NOT_FOUND', `There are no built-in problems for ${req.language} yet. Configure an AI provider to generate some.`);
  }
  if (problems.length < req.count) warnings.push(`Only ${problems.length} built-in problems exist for this language.`);
  if (exactMatches < problems.length) {
    warnings.push(`${problems.length - exactMatches} problem(s) are from a nearby topic or difficulty because the built-in bank is limited.`);
  }
  return { problems, sourceModeUsed: 'builtin', warnings };
}

interface AuthorContext {
  provider: ResolvedProvider;
  language: LanguageDefinition;
  difficulty: Difficulty;
  topic?: string;
  includeHints: boolean;
  research?: { notes: string; sources: Citation[] };
}

interface BatchResult {
  problems: ParsedAuthoredProblem[];
  rejected: string[];
  warnings: string[];
}

async function authorBatch(ctx: AuthorContext, slots: ProblemSlot[], avoidTitles: string[]): Promise<BatchResult> {
  const prompt = authorPrompt({
    language: ctx.language,
    difficulty: ctx.difficulty,
    slots,
    includeHints: ctx.includeHints,
    avoidTitles,
    research: ctx.research,
  });
  const run = (text: string) =>
    withRetry(() =>
      ctx.provider.adapter.complete(ctx.provider.config, {
        system: AUTHOR_SYSTEM,
        prompt: text,
        json: true,
        maxOutputTokens: Math.min(32_000, TOKENS_PER_PROBLEM * slots.length),
        timeoutMs: AUTHOR_TIMEOUT_MS,
      }),
    );

  const attempt = async (text: string): Promise<BatchResult & { truncated: boolean }> => {
    const completion = await run(text);
    const result: BatchResult & { truncated: boolean } = { problems: [], rejected: [], warnings: [], truncated: completion.truncated };
    let raw: unknown;
    try {
      raw = extractJson(completion.text);
    } catch {
      result.rejected.push(completion.truncated ? 'Output was cut off (max tokens).' : 'Output was not valid JSON.');
      return result;
    }
    const list = Array.isArray(raw) ? raw : Array.isArray((raw as { problems?: unknown }).problems) ? (raw as { problems: unknown[] }).problems : [];
    if (list.length === 0) result.rejected.push('No "problems" array in the output.');
    for (const item of list.slice(0, slots.length)) {
      const normalized = normalizeGeneratedProblem(item, {
        language: ctx.language,
        difficulty: ctx.difficulty,
        topic: ctx.topic,
        sources: ctx.research?.sources ?? [],
      });
      if (!normalized.ok) result.rejected.push(normalized.reason);
      else if (looksLikeNamedProblem(normalized.problem.title)) result.rejected.push(`"${normalized.problem.title}" resembles a well-known named problem.`);
      else {
        result.problems.push(normalized.problem);
        result.warnings.push(...normalized.warnings);
      }
    }
    return result;
  };

  const first = await attempt(prompt);
  if (first.truncated && first.problems.length === 0 && slots.length > 1) {
    // Too much output for one call: split the batch.
    const halves = await Promise.all(chunk(slots, Math.ceil(slots.length / 2)).map((s) => authorBatch(ctx, s, avoidTitles)));
    return {
      problems: halves.flatMap((h) => h.problems),
      rejected: halves.flatMap((h) => h.rejected),
      warnings: halves.flatMap((h) => h.warnings),
    };
  }
  if (first.problems.length >= slots.length || first.rejected.length === 0) return first;
  // One repair round with the validator's feedback (docs/02-ARCHITECTURE.md failure strategy).
  const missing = slots.slice(first.problems.length);
  const repaired = await attempt(
    repairPrompt(
      authorPrompt({ ...ctx, slots: missing, avoidTitles: [...avoidTitles, ...first.problems.map((p) => p.title)] }),
      first.rejected.slice(0, 6).join('\n'),
    ),
  );
  return {
    problems: [...first.problems, ...repaired.problems],
    rejected: repaired.problems.length ? repaired.rejected : [...first.rejected, ...repaired.rejected],
    warnings: [...first.warnings, ...repaired.warnings],
  };
}

async function researchStep(
  provider: ResolvedProvider,
  req: ParsedGenerateRequest,
  language: LanguageDefinition,
  warnings: string[],
): Promise<{ notes: string; summary: ResearchSummary } | undefined> {
  const research = provider.adapter.research;
  if (!research) {
    warnings.push(`${provider.adapter.label} has no web search; problems were generated from the model's own knowledge.`);
    return undefined;
  }
  const blockedDomains = Array.from(new Set([...req.preferences.excludeDomains, ...ALWAYS_BLOCKED_DOMAINS]));
  const allowedDomains = selectResearchDomains({
    language: language.id,
    topic: req.topic,
    custom: req.preferences.webDomains,
    useCurated: req.preferences.useCuratedSources,
    excluded: blockedDomains,
  });
  try {
    const result = await withRetry(() =>
      research.call(provider.adapter, provider.config, {
        system: RESEARCH_SYSTEM,
        prompt: researchPrompt(language, req.topic, req.difficulty, allowedDomains),
        allowedDomains,
        blockedDomains,
        maxOutputTokens: 6_000,
        timeoutMs: RESEARCH_TIMEOUT_MS,
      }),
    );
    if (result.sources.length < MIN_SOURCES_FOR_GROUNDING) {
      warnings.push('Web search returned too few usable sources, so these problems are labelled AI-generated instead of web-grounded.');
      return undefined;
    }
    return {
      notes: result.notes,
      summary: { queries: result.queries, sources: result.sources, searchSuggestionsHtml: result.searchSuggestionsHtml },
    };
  } catch (error) {
    if (isAppError(error) && (error.code === 'PROVIDER_AUTH_FAILED' || error.code === 'PROVIDER_NOT_CONFIGURED')) throw error;
    warnings.push(`Web research failed (${isAppError(error) ? error.message : 'unexpected error'}); continuing without grounding.`);
    return undefined;
  }
}

async function generateWithProvider(
  req: ParsedGenerateRequest,
  language: LanguageDefinition,
  providerReq: ProviderRequest,
  addSecret: AddSecret,
): Promise<GenerationOutcome> {
  const started = Date.now();
  const warnings: string[] = [];
  const provider = await resolveProvider(providerReq, addSecret);
  const wantsWeb = req.sourceMode === 'web-grounded' || req.sourceMode === 'hybrid';
  const research = wantsWeb ? await researchStep(provider, req, language, warnings) : undefined;
  const sourceModeUsed: SourceMode = wantsWeb && research ? req.sourceMode : 'ai-generated';

  const ctx: AuthorContext = {
    provider,
    language,
    difficulty: req.difficulty,
    topic: req.topic,
    includeHints: req.preferences.includeHints,
    research: research ? { notes: research.notes, sources: research.summary.sources } : undefined,
  };

  const slots = planSlots(language, req.topic, req.count);
  const batches = await mapLimit(chunk(slots, BATCH_SIZE), CONCURRENCY, (batch) =>
    authorBatch(ctx, batch, req.excludeTitles).catch((error: unknown) => {
      if (isAppError(error) && ['PROVIDER_AUTH_FAILED', 'PROVIDER_NOT_CONFIGURED', 'PROVIDER_RATE_LIMITED'].includes(error.code)) throw error;
      return { problems: [], rejected: [isAppError(error) ? error.message : 'Batch failed'], warnings: [] } satisfies BatchResult;
    }),
  );
  let authored = batches.flatMap((b) => b.problems);
  let rejected = batches.flatMap((b) => b.rejected);
  warnings.push(...batches.flatMap((b) => b.warnings).slice(0, 5));

  let deduped = dedupeByTitle(authored, req.excludeTitles);
  if (deduped.kept.length < req.count && Date.now() - started < TOP_UP_DEADLINE_MS) {
    const missing = planSlots(language, req.topic, req.count - deduped.kept.length);
    const topUp = await authorBatch(ctx, missing.slice(0, 4), [...req.excludeTitles, ...deduped.kept.map((p) => p.title)]).catch(
      (): BatchResult => ({ problems: [], rejected: [], warnings: [] }),
    );
    authored = [...deduped.kept, ...topUp.problems];
    rejected = [...rejected, ...topUp.rejected];
    deduped = dedupeByTitle(authored, req.excludeTitles);
  }

  const verified = await mapLimit(deduped.kept.slice(0, req.count), 2, verifyProblem);
  const problems: PublicProblem[] = [];
  for (const v of verified) {
    if (!v.ok) {
      rejected.push(v.reason);
      continue;
    }
    if (v.droppedTests > 0) warnings.push(`"${v.problem.title}": removed ${v.droppedTests} test(s) the canonical solution failed.`);
    problems.push(
      toPublicProblem(v.problem, {
        sourceMode: sourceModeUsed,
        verification: v.verification,
        provider: { id: provider.config.id, model: provider.config.model },
      }),
    );
  }

  if (deduped.dropped.length) warnings.push(`Dropped ${deduped.dropped.length} near-duplicate problem(s).`);
  if (rejected.length) {
    logger.warn('generate.rejected', { provider: provider.config.id, model: provider.config.model, count: rejected.length });
  }
  if (problems.length === 0) {
    throw new AppError('GENERATION_FAILED', 'The model did not produce any problems that passed validation. Try again or choose another model.', {
      details: { reasons: rejected.slice(0, 5) },
    });
  }
  if (problems.length < req.count) {
    warnings.push(`${req.count - problems.length} problem(s) failed validation and were skipped.`);
  }
  if (!judge0Configured() && language.evaluation === 'function') {
    warnings.push('Generated tests were schema-checked but not executed against the canonical solution (no Judge0 configured).');
  }
  return {
    problems,
    sourceModeUsed,
    providerUsed: { id: provider.config.id, model: provider.config.model },
    warnings,
    research: research?.summary,
  };
}

export async function generateProblemSet(req: ParsedGenerateRequest, addSecret: AddSecret): Promise<GenerationOutcome> {
  const language = getLanguage(req.language);
  if (!language) throw new AppError('VALIDATION_FAILED', `Unknown skill "${req.language}".`);
  const warnings: string[] = [];
  if (language.runner === 'remote' && !judge0Configured()) {
    warnings.push(`${language.name} code runs on Judge0, which is not configured here: you can write solutions but not run them.`);
  }
  if (req.sourceMode === 'builtin') return builtinOutcome(req, warnings);

  const chain = [req.provider, req.fallbackProvider].filter((p): p is ProviderRequest => Boolean(p));
  if (chain.length === 0 && !req.fallbackToBuiltin) {
    throw new AppError('PROVIDER_NOT_CONFIGURED', 'Choose an AI provider (Settings → Providers) or use Built-in mode.');
  }
  let lastError: unknown;
  for (const [index, providerReq] of chain.entries()) {
    try {
      const outcome = await generateWithProvider(req, language, providerReq, addSecret);
      if (index > 0) outcome.warnings.unshift(`The primary provider failed; used your fallback provider (${providerReq.id}).`);
      outcome.warnings.unshift(...warnings);
      return outcome;
    } catch (error) {
      lastError = error;
      logger.warn('generate.provider_failed', {
        provider: providerReq.id,
        model: providerReq.model,
        errorCode: isAppError(error) ? error.code : 'INTERNAL',
      });
    }
  }
  if (req.fallbackToBuiltin) {
    const reason = isAppError(lastError) ? lastError.message : 'no provider configured';
    return builtinOutcome(req, [...warnings, `AI generation unavailable (${reason}); showing built-in problems instead.`]);
  }
  throw lastError ?? new AppError('GENERATION_FAILED', 'Generation failed.');
}

/** Single-problem regeneration with learner feedback (docs/06 "Regeneration"). */
export async function regenerateProblem(
  input: {
    problem: { title: string; statement: string; language: string; topics: string[]; difficulty: Difficulty };
    feedback: string;
    preserve: Array<'language' | 'topic' | 'difficulty'>;
    difficulty?: Difficulty;
    sourceMode: Exclude<SourceMode, 'builtin'>;
    provider: ProviderRequest;
  },
  addSecret: AddSecret,
): Promise<{ problem: PublicProblem; warnings: string[] }> {
  const language = getLanguage(input.problem.language);
  if (!language) throw new AppError('VALIDATION_FAILED', `Unknown skill "${input.problem.language}".`);
  const difficulty = input.preserve.includes('difficulty') ? input.problem.difficulty : (input.difficulty ?? input.problem.difficulty);
  const topic = input.preserve.includes('topic') ? input.problem.topics[0] : undefined;
  const provider = await resolveProvider(input.provider, addSecret);
  const warnings: string[] = [];
  const wantsWeb = input.sourceMode !== 'ai-generated';
  const req = {
    language: language.id,
    topic,
    difficulty,
    count: 1,
    sourceMode: input.sourceMode,
    fallbackToBuiltin: false,
    preferences: { includeHints: true, useCuratedSources: true, webDomains: [], excludeDomains: [] },
    excludeTitles: [input.problem.title],
    excludeIds: [],
  } satisfies ParsedGenerateRequest;
  const research = wantsWeb ? await researchStep(provider, req, language, warnings) : undefined;
  const prompt = authorPrompt({
    language,
    difficulty,
    slots: planSlots(language, topic, 1),
    includeHints: true,
    avoidTitles: [input.problem.title],
    research: research ? { notes: research.notes, sources: research.summary.sources } : undefined,
    feedback: { originalTitle: input.problem.title, originalStatement: input.problem.statement, feedback: input.feedback },
  });
  let reasons: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const completion = await withRetry(() =>
      provider.adapter.complete(provider.config, {
        system: AUTHOR_SYSTEM,
        prompt: attempt === 0 ? prompt : repairPrompt(prompt, reasons.join('\n')),
        json: true,
        maxOutputTokens: TOKENS_PER_PROBLEM,
        timeoutMs: AUTHOR_TIMEOUT_MS,
      }),
    );
    let raw: unknown;
    try {
      raw = extractJson(completion.text);
    } catch {
      reasons = ['Output was not valid JSON.'];
      continue;
    }
    const item = Array.isArray(raw) ? raw[0] : ((raw as { problems?: unknown[] }).problems?.[0] ?? raw);
    const normalized = normalizeGeneratedProblem(item, { language, difficulty, topic, sources: research?.summary.sources ?? [] });
    if (!normalized.ok) {
      reasons = [normalized.reason];
      continue;
    }
    const verified = await verifyProblem(normalized.problem);
    if (!verified.ok) {
      reasons = [verified.reason];
      continue;
    }
    return {
      problem: toPublicProblem(verified.problem, {
        sourceMode: research ? input.sourceMode : 'ai-generated',
        verification: verified.verification,
        provider: { id: provider.config.id, model: provider.config.model },
      }),
      warnings,
    };
  }
  throw new AppError('GENERATION_FAILED', 'Could not regenerate a valid problem. Try different feedback or another model.', {
    details: { reasons: reasons.slice(0, 3) },
  });
}
