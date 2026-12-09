import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { serverEnv } from '@/lib/server/env';
import { ProtectedMaterialSchema, type ProtectedMaterial } from '@/lib/schemas/problem';
import { AppError } from './errors';
import { logger } from './logger';

/**
 * Hidden tests and canonical solutions travel to the browser only as an AES-256-GCM
 * sealed token. The server unseals it on /api/submit and /api/solution. This keeps the
 * deployment stateless (no database needed) while hidden expectations stay unreadable
 * until the learner submits.
 */
const VERSION = 'v1';
let ephemeralKey: Buffer | undefined;
let warned = false;

function key(): Buffer {
  const env = serverEnv();
  if (env.APP_SECRET && env.APP_SECRET.length >= 32) {
    return createHash('sha256').update(`codeforge-seal:${env.APP_SECRET}`).digest();
  }
  if (!env.isProduction) {
    // Deterministic development key: protecting hidden tests from the local developer is moot.
    return createHash('sha256').update('codeforge-seal:development-only-key').digest();
  }
  if (!warned) {
    logger.warn('seal.ephemeral_key', { reason: 'APP_SECRET missing or shorter than 32 characters' });
    warned = true;
  }
  ephemeralKey ??= randomBytes(32);
  return ephemeralKey;
}

export function seal(material: ProtectedMaterial): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(`${VERSION}:${material.problemId}`));
  const body = Buffer.concat([cipher.update(JSON.stringify(material), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64url'), tag.toString('base64url'), body.toString('base64url')].join('.');
}

export function unseal(token: string, problemId: string): ProtectedMaterial {
  const [version, ivPart, tagPart, bodyPart] = token.split('.');
  if (version !== VERSION || !ivPart || !tagPart || !bodyPart) {
    throw new AppError('SEALED_INVALID', 'This problem bundle is malformed. Regenerate the problem set.');
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(ivPart, 'base64url'));
    decipher.setAAD(Buffer.from(`${VERSION}:${problemId}`));
    decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
    const json = Buffer.concat([decipher.update(Buffer.from(bodyPart, 'base64url')), decipher.final()]).toString('utf8');
    const material = ProtectedMaterialSchema.parse(JSON.parse(json));
    if (material.problemId !== problemId) throw new Error('problem id mismatch');
    return material;
  } catch {
    throw new AppError(
      'SEALED_INVALID',
      'This problem bundle can no longer be opened (the server secret changed or the data was modified). Regenerate the problem set.',
    );
  }
}
