import { expect, test, type Page } from '@playwright/test';

const SOLUTION = `function createCounter(start = 0) {
  let count = start;
  return {
    increment() { count += 1; return count; },
    decrement() { count -= 1; return count; },
    value() { return count; },
  };
}
`;

/** Replace the Monaco model content (typing would fight auto-closing brackets). */
async function setEditorCode(page: Page, code: string) {
  await page.waitForFunction(() => {
    const w = window as unknown as { monaco?: { editor: { getModels(): unknown[] } } };
    return Boolean(w.monaco && w.monaco.editor.getModels().length > 0);
  });
  await page.evaluate((value) => {
    const w = window as unknown as { monaco: { editor: { getEditors(): Array<{ setValue(v: string): void }> } } };
    w.monaco.editor.getEditors()[0]?.setValue(value);
  }, code);
}

function collectCspViolations(page: Page): string[] {
  const violations: string[] = [];
  page.on('console', (msg) => {
    if (/Content Security Policy|Refused to (load|execute|apply|create|connect|frame)/i.test(msg.text())) violations.push(msg.text());
  });
  return violations;
}

test('golden path: built-in JS → run → hint → submit → progress', async ({ page }) => {
  const violations = collectCspViolations(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Choose what to practice' })).toBeVisible();

  await page.getByLabel('Language').selectOption('javascript');
  await page.getByLabel('Topic').fill('closures');
  await page.getByRole('radio', { name: 'Easy' }).click();
  await page.getByRole('spinbutton', { name: 'question count' }).fill('3');
  await page.getByLabel('Source').selectOption('builtin');
  await page.getByRole('button', { name: /Generate 3 Questions/ }).click();

  await expect(page).toHaveURL(/\/problem-sets\/set_/);
  await expect(page.getByRole('listitem').filter({ hasText: 'Private Counter Factory' })).toBeVisible();
  await page.getByRole('link', { name: /Private Counter Factory/ }).click();

  await expect(page.getByRole('heading', { name: 'Private Counter Factory', level: 1 })).toBeVisible();
  await expect(page.getByText('Loading editor…')).toHaveCount(0, { timeout: 30_000 });

  // Starter code fails and the failure shows input / expected / actual.
  await page.getByRole('button', { name: /Run/ }).click();
  await expect(page.getByText('Some tests failed')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('expected', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('actual', { exact: true }).first()).toBeVisible();

  // Built-in hint works without any API key.
  await page.getByRole('button', { name: 'Show a hint' }).click();
  await expect(page.getByText('Hint 1.')).toBeVisible();

  await setEditorCode(page, SOLUTION);
  await page.getByRole('button', { name: /Run/ }).click();
  await expect(page.getByText('All tests passed')).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Accepted — all hidden tests passed')).toBeVisible({ timeout: 30_000 });

  // Code survives navigation (stored locally).
  await page.goto('/progress');
  await expect(page.getByRole('heading', { name: 'Topic mastery' })).toBeVisible();
  await expect(page.getByText('1 started')).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Closures' })).toBeVisible();

  expect(violations).toEqual([]);
});

test('AI tab explains how to configure a provider when none is set', async ({ page }) => {
  await page.goto('/dashboard');
  await page.getByLabel('Source').selectOption('builtin');
  await page.getByRole('button', { name: /Generate/ }).click();
  await expect(page).toHaveURL(/\/problem-sets\//);
  await page.getByRole('link', { name: /\d\./ }).first().click();
  await page.getByRole('tab', { name: 'AI tutor' }).click();
  await expect(page.getByText('No AI provider configured.')).toBeVisible();
});

test('API keys are never rendered or persisted after saving', async ({ page }) => {
  const fakeKey = 'sk-test-THISISNOTAREALKEY1234567890';
  await page.goto('/settings/providers');
  await page.locator('#key-openai').fill(fakeKey);
  await page.locator('form').filter({ has: page.locator('#key-openai') }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('A key is set for this session.')).toBeVisible();

  expect(await page.content()).not.toContain(fakeKey);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(storage).not.toContain(fakeKey);
});

test('security headers and cross-origin API rejection', async ({ page, request }) => {
  const response = await page.goto('/dashboard');
  const csp = response?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("script-src 'self' 'nonce-");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(response?.headers()['x-content-type-options']).toBe('nosniff');

  const sandbox = await request.get('/sandbox/runner.html');
  expect(sandbox.headers()['content-security-policy']).toContain("default-src 'none'");

  const crossOrigin = await request.post('/api/solution', {
    headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
    data: { problemId: 'x', sealed: 'v1.a.b.c' },
  });
  expect(crossOrigin.status()).toBe(403);

  const sandboxOrigin = await request.post('/api/solution', {
    headers: { origin: 'null', 'content-type': 'application/json' },
    data: { problemId: 'x', sealed: 'v1.a.b.c' },
  });
  expect(sandboxOrigin.status()).toBe(403);
});
