import 'server-only';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { AppError } from './errors';

/**
 * SSRF guard for user-supplied base URLs (OpenAI-compatible providers).
 * docs/09-SECURITY.md: allowlist protocols, block private ranges, resolve DNS,
 * no redirects (enforced by callers with `redirect: 'manual'`), size/time limits.
 */

function ipv4ToInt(ip: string): number {
  return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

const PRIVATE_V4: Array<[string, number]> = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
];

export function isPrivateAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) {
    const value = ipv4ToInt(ip);
    return PRIVATE_V4.some(([base, bits]) => {
      const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
      return (value & mask) === (ipv4ToInt(base) & mask);
    });
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    const mapped = lower.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped?.[1]) return isPrivateAddress(mapped[1]);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(lower);
  }
  return true;
}

export interface SafeUrlOptions {
  allowPrivate: boolean;
}

export async function assertSafeBaseUrl(raw: string, options: SafeUrlOptions): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AppError('UNSAFE_URL', 'Base URL is not a valid URL.');
  }
  if (url.username || url.password) throw new AppError('UNSAFE_URL', 'Base URL must not contain credentials.');
  if (url.hash || url.search) throw new AppError('UNSAFE_URL', 'Base URL must not contain a query string or fragment.');

  const host = url.hostname.replace(/^\[|\]$/g, '');
  const isLocalName = host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local');

  if (url.protocol !== 'https:') {
    const localHttpAllowed = options.allowPrivate && url.protocol === 'http:';
    if (!localHttpAllowed) throw new AppError('UNSAFE_URL', 'Base URL must use https.');
  }

  if (options.allowPrivate) return url;

  if (isLocalName) throw new AppError('UNSAFE_URL', 'Private or local hosts are not allowed for provider base URLs.');
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true }).catch(() => []);
  if (addresses.length === 0) throw new AppError('UNSAFE_URL', 'Base URL host could not be resolved.');
  if (addresses.some((a) => isPrivateAddress(a.address))) {
    throw new AppError('UNSAFE_URL', 'Private or local hosts are not allowed for provider base URLs.');
  }
  return url;
}
