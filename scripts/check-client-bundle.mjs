/**
 * Post-build guard (docs/15 "verify no secret values are present in client bundles").
 * Fails if the browser bundle (.next/static) contains:
 *  - provider-key-shaped strings or the values of server-only env vars
 *  - server-only env var names (a sign that server code leaked into the client)
 *  - built-in problem ids (fixtures carry hidden tests + solutions and must stay server-only)
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const staticDir = join(root, '.next', 'static');
if (!existsSync(staticDir)) {
  console.error('[bundle-check] .next/static not found — run `npm run build` first.');
  process.exit(1);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(js|css|html|json|txt)$/.test(name)) yield full;
  }
}

const SERVER_ENV = ['OPENAI_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY', 'XAI_API_KEY', 'JUDGE0_API_KEY', 'APP_SECRET', 'DATABASE_URL'];
const secretValues = SERVER_ENV.map((k) => process.env[k]).filter((v) => v && v.length >= 8);
const keyPatterns = [/sk-[A-Za-z0-9_-]{20,}/, /AIza[0-9A-Za-z_-]{30,}/, /xai-[A-Za-z0-9_-]{20,}/];

const fixtureIds = [];
for (const file of readdirSync(join(root, 'content', 'problems'))) {
  if (!file.endsWith('.ts')) continue;
  const text = readFileSync(join(root, 'content', 'problems', file), 'utf8');
  for (const match of text.matchAll(/^\s{4}id: '([a-z0-9-]+)'/gm)) fixtureIds.push(match[1]);
}

const problems = [];
let files = 0;
for (const file of walk(staticDir)) {
  files += 1;
  const text = readFileSync(file, 'utf8');
  const rel = file.slice(root.length + 1);
  for (const value of secretValues) if (text.includes(value)) problems.push(`${rel}: contains the value of a server-only environment variable`);
  for (const pattern of keyPatterns) if (pattern.test(text)) problems.push(`${rel}: contains a string shaped like a provider API key (${pattern})`);
  for (const name of SERVER_ENV) if (text.includes(name)) problems.push(`${rel}: references server-only env var ${name}`);
  for (const id of fixtureIds) if (text.includes(id)) problems.push(`${rel}: contains built-in problem id "${id}" (fixtures must stay server-only)`);
}

if (problems.length) {
  console.error(`[bundle-check] FAILED (${problems.length} issue(s)):\n - ${problems.slice(0, 30).join('\n - ')}`);
  process.exit(1);
}
console.log(`[bundle-check] OK — scanned ${files} client files; no secrets, server env names or fixtures found (${fixtureIds.length} fixture ids checked).`);
