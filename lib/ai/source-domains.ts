/**
 * Curated documentation sources for web-grounded research (client-safe data).
 *
 * Research uses only the groups relevant to the requested language/topic, ordered
 * tier-1 (official docs and specs) first, so each provider's domain-filter limit is spent
 * on the best sources: OpenAI accepts up to 100 allowed domains, xAI up to 5, and Gemini
 * has no filter (the list is passed as a preference in the prompt).
 */
export interface SourceDomainGroup {
  id: string;
  label: string;
  domains: readonly string[];
}

export const SOURCE_DOMAIN_GROUPS = [
  {
    id: 'web-platform',
    label: 'Web platform / JavaScript',
    domains: [
      'developer.mozilla.org',
      'web.dev',
      'developer.chrome.com',
      'html.spec.whatwg.org',
      'dom.spec.whatwg.org',
      'tc39.es',
      'w3.org',
      'ecma-international.org',
    ],
  },
  {
    id: 'js-runtime',
    label: 'JavaScript / TypeScript / Node',
    domains: ['javascript.info', 'typescriptlang.org', 'nodejs.org', 'npmjs.com', 'bun.sh', 'deno.com'],
  },
  {
    id: 'frontend-frameworks',
    label: 'React / frontend frameworks',
    domains: ['react.dev', 'reactrouter.com', 'nextjs.org', 'vuejs.org', 'angular.dev', 'svelte.dev', 'solidjs.com', 'nuxt.com', 'astro.build'],
  },
  {
    id: 'state-ui',
    label: 'State management / data / UI',
    domains: ['redux.js.org', 'tanstack.com', 'zustand.docs.pmnd.rs', 'mui.com', 'radix-ui.com', 'chakra-ui.com', 'getbootstrap.com', 'tailwindcss.com'],
  },
  {
    id: 'build-tools',
    label: 'Build tools / compilers / linting',
    domains: ['vite.dev', 'webpack.js.org', 'rollupjs.org', 'babeljs.io', 'eslint.org', 'prettier.io', 'typescript-eslint.io'],
  },
  {
    id: 'testing',
    label: 'Testing',
    domains: ['jestjs.io', 'vitest.dev', 'testing-library.com', 'playwright.dev', 'cypress.io'],
  },
  {
    id: 'node-backend',
    label: 'Backend / Node ecosystem',
    domains: ['expressjs.com', 'fastify.dev', 'nestjs.com', 'koa.nodejs.org'],
  },
  {
    id: 'python',
    label: 'Python',
    domains: ['python.org', 'docs.python.org', 'docs.djangoproject.com', 'fastapi.tiangolo.com', 'flask.palletsprojects.com', 'sqlalchemy.org'],
  },
  {
    id: 'databases',
    label: 'Databases',
    domains: ['postgresql.org', 'sqlite.org', 'redis.io', 'mongodb.com', 'mariadb.org', 'mysql.com'],
  },
  {
    id: 'other-languages',
    label: 'Other programming languages',
    domains: ['go.dev', 'rust-lang.org', 'doc.rust-lang.org', 'kotlinlang.org', 'swift.org', 'php.net', 'ruby-lang.org', 'perl.org', 'cppreference.com'],
  },
  {
    id: 'api-protocols',
    label: 'API / data / protocols',
    domains: ['graphql.org', 'grpc.io', 'protobuf.dev', 'spec.openapis.org'],
  },
  {
    id: 'devops',
    label: 'Git / DevOps / cloud',
    domains: ['git-scm.com', 'docs.github.com', 'gitlab.com', 'docker.com', 'kubernetes.io', 'developer.hashicorp.com'],
  },
  {
    id: 'security',
    label: 'Security',
    domains: ['owasp.org', 'cheatsheetseries.owasp.org'],
  },
  {
    id: 'open-learning',
    label: 'Open learning / practice',
    domains: ['freecodecamp.org', 'exercism.org', 'theodinproject.com'],
  },
  {
    id: 'general',
    label: 'General developer docs',
    domains: ['learn.microsoft.com'],
  },
] as const satisfies readonly SourceDomainGroup[];

export type SourceGroupId = (typeof SOURCE_DOMAIN_GROUPS)[number]['id'];

/** Official documentation and specifications — always preferred first. */
export const TIER1_DOMAINS: readonly string[] = [
  'developer.mozilla.org',
  'react.dev',
  'typescriptlang.org',
  'nodejs.org',
  'html.spec.whatwg.org',
  'dom.spec.whatwg.org',
  'tc39.es',
  'web.dev',
  'nextjs.org',
  'vite.dev',
  'docs.python.org',
  'docs.djangoproject.com',
  'fastapi.tiangolo.com',
  'postgresql.org',
  'sqlite.org',
  'cppreference.com',
  'go.dev',
  'doc.rust-lang.org',
  'owasp.org',
];

export const ALL_SOURCE_DOMAINS: readonly string[] = Array.from(new Set(SOURCE_DOMAIN_GROUPS.flatMap((g) => g.domains)));

/** Groups searched for each skill, most relevant first. Unknown skills use every tier-1 domain. */
const LANGUAGE_GROUPS: Record<string, SourceGroupId[]> = {
  javascript: ['web-platform', 'js-runtime', 'node-backend', 'testing', 'open-learning'],
  typescript: ['js-runtime', 'web-platform', 'build-tools', 'testing', 'open-learning'],
  react: ['frontend-frameworks', 'web-platform', 'js-runtime', 'state-ui', 'testing', 'build-tools'],
  html: ['web-platform', 'security', 'open-learning'],
  css: ['web-platform', 'state-ui', 'open-learning'],
  python: ['python', 'databases', 'open-learning'],
  sql: ['databases', 'python'],
  java: ['other-languages', 'open-learning', 'general'],
  cpp: ['other-languages', 'open-learning'],
  go: ['other-languages', 'api-protocols', 'devops', 'open-learning'],
};

/** Topic keywords that pull in extra groups regardless of language. */
const TOPIC_GROUPS: Array<[RegExp, SourceGroupId]> = [
  [/test|mock|e2e/, 'testing'],
  [/secur|xss|csrf|auth|crypt|owasp/, 'security'],
  [/sql|database|query|join|index/, 'databases'],
  [/graphql|grpc|protobuf|rest|api|openapi/, 'api-protocols'],
  [/git|docker|kubernetes|deploy|ci/, 'devops'],
  [/state|redux|store|query|form/, 'state-ui'],
  [/build|bundl|lint|compil|module/, 'build-tools'],
  [/server|express|middleware|http/, 'node-backend'],
];

export interface DomainSelectionInput {
  language: string;
  topic?: string;
  /** Learner-chosen extra domains; always first. */
  custom: string[];
  useCurated: boolean;
  excluded: string[];
}

function isExcluded(domain: string, excluded: string[]): boolean {
  return excluded.some((e) => domain === e || domain.endsWith(`.${e}`));
}

/**
 * Ordered, de-duplicated list of domains to research: custom → tier-1 of relevant groups →
 * rest of relevant groups → general docs. Callers truncate to their provider's limit.
 */
export function selectResearchDomains(input: DomainSelectionInput): string[] {
  const ordered: string[] = [...input.custom];
  if (input.useCurated) {
    const groupIds = new Set<SourceGroupId>(LANGUAGE_GROUPS[input.language] ?? []);
    const topic = input.topic?.toLowerCase() ?? '';
    for (const [pattern, id] of TOPIC_GROUPS) if (topic && pattern.test(topic)) groupIds.add(id);
    const relevant = SOURCE_DOMAIN_GROUPS.filter((g) => groupIds.has(g.id))
      .sort((a, b) => [...groupIds].indexOf(a.id) - [...groupIds].indexOf(b.id))
      .flatMap((g) => g.domains);
    if (relevant.length === 0) ordered.push(...TIER1_DOMAINS);
    ordered.push(...relevant.filter((d) => TIER1_DOMAINS.includes(d)));
    ordered.push(...relevant);
    ordered.push('learn.microsoft.com');
  }
  return Array.from(new Set(ordered.map((d) => d.toLowerCase()))).filter((d) => !isExcluded(d, input.excluded));
}
