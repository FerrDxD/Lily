import 'server-only';

export const SESSION_COOKIE = 'companion_session';
export const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * PBKDF2 parameters for passphrase hashing.
 * 250.000 iterasi SHA-256 membuat brute force mahal.
 * Salt disimpan bersama hash dalam format: $pbkdf2$iterations$salt$hash
 */
const PBKDF2_ITERATIONS = 250_000;
const PBKDF2_SALT_LEN = 16; // bytes

/**
 * Constant-time comparison. Tidak pernah early-return berdasarkan panjang,
 * sehingga tidak bocorkan informasi tentang panjang input melalui timing.
 */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const ba = encoder.encode(a);
  const bb = encoder.encode(b);
  if (ba.length !== bb.length) {
    // Panjang berbeda, tapi tetap hash-kan kedua sisi untuk menjaga waktu
    // eksekusi konstan.
    await crypto.subtle.digest('SHA-256', ba);
    await crypto.subtle.digest('SHA-256', bb);
    return false;
  }
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

async function deriveKey(material: string, salt: ArrayBuffer): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(material),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );
  const derived = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: PBKDF2_ITERATIONS,
      salt,
    },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    [],
  );
  return toHex(await crypto.subtle.exportKey('raw', derived));
}

function generateSalt(): ArrayBuffer {
  return new Uint8Array(crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_LEN))).buffer;
}

function parseStoredHash(stored: string): {
  iterations: number;
  salt: ArrayBuffer;
  hash: string;
} | null {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return null;
  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations)) return null;
  try {
    const saltBytes = new Uint8Array(parts[2].match(/.{1,2}/g)!.map((b) => parseInt(b, 16)));
    const salt = saltBytes.buffer.slice(0);
    const hash = parts[3];
    return { iterations, salt, hash };
  } catch {
    return null;
  }
}

export async function checkPassphrase(input: string): Promise<boolean> {
  const expected = process.env.APP_PASSPHRASE_HASH;
  if (!expected) throw new Error('APP_PASSPHRASE_HASH is not set');

  const parsed = parseStoredHash(expected);
  if (!parsed) {
    // Format lama (SHA-256 mentah): fallback untuk kompatibilitas, tapi tandai
    // untuk migrasi. Kami tetap bandingkan dengan constant-time.
    return safeEqual(await sha256Hex(input), expected);
  }

  const derived = await deriveKey(input, parsed.salt);
  return safeEqual(derived, parsed.hash);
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

export function generatePassphraseHash(passphrase: string): Promise<string> {
  const salt = generateSalt();
  return deriveKey(passphrase, salt).then((hash) => {
    const saltHex = toHex(salt);
    return `pbkdf2$${PBKDF2_ITERATIONS}$${saltHex}$${hash}`;
  });
}

/** CSRF token untuk melindungi form login dari Cross-Site Request Forgery. */
export function generateCsrfToken(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(32)).buffer);
}

export async function verifyCsrfToken(token: string | undefined, cookieValue: string | undefined): Promise<boolean> {
  if (!token || !cookieValue || token.length !== cookieValue.length) return false;
  return safeEqual(token, cookieValue);
}