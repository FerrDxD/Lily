import 'server-only';

export const SESSION_COOKIE = 'companion_session';
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(input)));
}

async function hmac(data: string): Promise<string> {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) throw new Error('COOKIE_SECRET is not set');
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return Buffer.from(sig).toString('base64url');
}

export async function checkPassphrase(input: string): Promise<boolean> {
  const expected = process.env.APP_PASSPHRASE_HASH;
  if (!expected) throw new Error('APP_PASSPHRASE_HASH is not set');
  return safeEqual(await sha256Hex(input), expected);
}

export async function createSessionValue(): Promise<string> {
  const exp = Date.now() + SESSION_TTL_MS;
  return `${exp}.${await hmac(String(exp))}`;
}

export async function verifySession(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const [exp, sig] = value.split('.');
  if (!exp || !sig || !Number.isFinite(Number(exp))) return false;
  if (Number(exp) < Date.now()) return false;
  try {
    return safeEqual(sig, await hmac(exp));
  } catch {
    return false;
  }
}
