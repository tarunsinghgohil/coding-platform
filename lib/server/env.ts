import 'server-only';
import { z } from 'zod';

const bool = (fallback: boolean) =>
  z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((v) => (v === undefined || v === '' ? fallback : v === 'true' || v === '1'));

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

const isProduction = process.env.NODE_ENV === 'production';

const EnvSchema = z.object({
  APP_BASE_URL: optionalString,
  APP_SECRET: optionalString,
  ALLOW_SERVER_PROVIDER_KEYS: bool(false),
  ALLOW_PRIVATE_PROVIDER_URLS: bool(!isProduction),
  OPENAI_API_KEY: optionalString,
  GOOGLE_GENERATIVE_AI_API_KEY: optionalString,
  XAI_API_KEY: optionalString,
  JUDGE0_BASE_URL: optionalString,
  JUDGE0_API_KEY: optionalString,
  JUDGE0_AUTH_HEADER: optionalString,
  JUDGE0_RAPIDAPI_HOST: optionalString,
});

export type ServerEnv = z.output<typeof EnvSchema> & { isProduction: boolean };

let cached: ServerEnv | undefined;

/** Server-only configuration. Never import this from a client component. */
export function serverEnv(): ServerEnv {
  cached ??= { ...EnvSchema.parse(process.env), isProduction };
  return cached;
}

/** For tests only. */
export function resetServerEnvCache() {
  cached = undefined;
}
