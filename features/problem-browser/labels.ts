import type { SourceMode, Verification } from '@/lib/schemas/problem';
import type { ProblemStatus } from '@/features/practice/schema';

export const SOURCE_MODE_LABEL: Record<SourceMode, string> = {
  builtin: 'Built-in',
  'ai-generated': 'AI generated',
  'web-grounded': 'Web grounded',
  hybrid: 'Hybrid',
};

export const STATUS_LABEL: Record<ProblemStatus, string> = {
  unseen: 'Not started',
  attempted: 'Attempted',
  passed: 'Visible tests pass',
  failed: 'Failing',
  solved: 'Solved',
};

/** Icons are paired with text so status never relies on colour alone. */
export const STATUS_ICON: Record<ProblemStatus, string> = {
  unseen: '○',
  attempted: '◐',
  passed: '◑',
  failed: '✗',
  solved: '✓',
};

export const VERIFICATION_LABEL: Record<Verification, { label: string; help: string }> = {
  canonical: { label: 'Curated', help: 'Hand-written problem whose solution is verified by the test suite.' },
  verified: { label: 'Tests verified', help: 'The canonical solution passed every test on the execution service.' },
  unverified: { label: 'Tests not executed', help: 'Tests were schema-checked but not executed against the solution. Report a broken test with Regenerate.' },
};
