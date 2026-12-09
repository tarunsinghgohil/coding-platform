/**
 * Secret redaction for logs and error messages. Applied to everything the logger
 * writes, so a provider key that slips into an error string is still scrubbed.
 */
const SECRET_PATTERNS: RegExp[] = [
  /sk-[A-Za-z0-9_-]{10,}/g, // OpenAI-style
  /AIza[0-9A-Za-z_-]{20,}/g, // Google API keys
  /xai-[A-Za-z0-9_-]{10,}/g, // xAI
  /gsk_[A-Za-z0-9]{10,}/g, // Groq-style
  /(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /([?&](?:key|api_key|apikey|token|access_token)=)[^&\s"']+/gi,
];

const SENSITIVE_KEYS = /^(api[-_]?key|apikey|authorization|x-api-key|x-goog-api-key|x-auth-token|x-rapidapi-key|password|secret|token|cookie|set-cookie|sourcecode|source_code|code|usercode)$/i;

export function redactString(input: string, extraSecrets: string[] = []): string {
  let out = input;
  for (const secret of extraSecrets) {
    if (secret && secret.length >= 6) out = out.split(secret).join('[REDACTED]');
  }
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, (match, prefix: string | undefined) =>
      typeof prefix === 'string' && /[?&]/.test(prefix) ? `${prefix}[REDACTED]` : '[REDACTED]',
    );
  }
  return out;
}

export function redact(value: unknown, extraSecrets: string[] = [], depth = 0): unknown {
  if (depth > 6) return '[MaxDepth]';
  if (typeof value === 'string') return redactString(value, extraSecrets);
  if (Array.isArray(value)) return value.map((v) => redact(v, extraSecrets, depth + 1));
  if (value instanceof Error) return { name: value.name, message: redactString(value.message, extraSecrets) };
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      out[key] = SENSITIVE_KEYS.test(key) ? '[REDACTED]' : redact(v, extraSecrets, depth + 1);
    }
    return out;
  }
  return value;
}
