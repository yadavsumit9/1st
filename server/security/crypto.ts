import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

let cachedLocalDevKey: Buffer | null = null;

export class CryptoConfigurationError extends Error {
  readonly statusCode = 503;
  readonly code = 'ENCRYPTION_KEY_MISSING';

  constructor(message: string) {
    super(message);
    this.name = 'CryptoConfigurationError';
  }
}

export function getEncryptionKeyStatus(): {
  configured: boolean;
  valid: boolean;
  reason: string | null;
} {
  const raw = process.env.HAPPIME_ENCRYPTION_KEY?.trim();
  if (!raw) {
    return {
      configured: false,
      valid: false,
      reason: 'HAPPIME_ENCRYPTION_KEY is not set.',
    };
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw) || raw.length >= 32) {
    return { configured: true, valid: true, reason: null };
  }
  return {
    configured: true,
    valid: false,
    reason:
      'HAPPIME_ENCRYPTION_KEY must be at least 32 characters (or 64 hexadecimal characters).',
  };
}

export function isProductionEncryptionKeyConfigured(): boolean {
  return getEncryptionKeyStatus().valid;
}

function getOrCreateLocalDevKey(): Buffer {
  if (cachedLocalDevKey) return cachedLocalDevKey;
  if (process.env.NODE_ENV === 'production') {
    throw new CryptoConfigurationError(
      'HAPPIME_ENCRYPTION_KEY must be configured (32+ characters or 64-char hex) in production.',
    );
  }
  const keyFile = path.resolve(process.cwd(), 'data/.happime-local-master.key');
  try {
    if (fs.existsSync(keyFile)) {
      const stored = fs.readFileSync(keyFile, 'utf8').trim();
      if (/^[0-9a-fA-F]{64}$/.test(stored)) {
        cachedLocalDevKey = Buffer.from(stored, 'hex');
        return cachedLocalDevKey;
      }
    }
    fs.mkdirSync(path.dirname(keyFile), { recursive: true });
    const generated = crypto.randomBytes(32);
    fs.writeFileSync(keyFile, generated.toString('hex'), { mode: 0o600 });
    cachedLocalDevKey = generated;
    return generated;
  } catch {
    cachedLocalDevKey = crypto.randomBytes(32);
    return cachedLocalDevKey;
  }
}

function getEncryptionKey(): Buffer {
  const raw = process.env.HAPPIME_ENCRYPTION_KEY?.trim();
  if (raw && /^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  if (raw && raw.length >= 32) {
    return crypto.createHash('sha256').update(raw, 'utf8').digest();
  }
  return getOrCreateLocalDevKey();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function hmacSha256Hex(secret: string, payload: string | Buffer): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function hmacSha256Base64(secret: string, payload: string | Buffer): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64');
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function encryptSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(ciphertext: string): string | null {
  if (!ciphertext || !ciphertext.startsWith('v1:')) return null;
  const parts = ciphertext.split(':');
  if (parts.length !== 4) return null;
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(parts[1], 'base64');
    const tag = Buffer.from(parts[2], 'base64');
    const data = Buffer.from(parts[3], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function encryptSecretsRecord(
  secrets: Record<string, string>,
): string {
  return encryptSecret(JSON.stringify(secrets));
}

export function decryptSecretsRecord(
  encrypted: string | null | undefined,
): Record<string, string> {
  if (!encrypted) return {};
  const raw = decryptSecret(encrypted);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const result: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') result[k] = v;
      }
      return result;
    }
    return {};
  } catch {
    return {};
  }
}

export function maskSecret(secret: string | undefined | null): string {
  if (!secret) return '';
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••••••${trimmed.slice(-4)}`;
}

export function maskSecretsRecord(
  secrets: Record<string, string>,
): Record<string, string> {
  const masked: Record<string, string> = {};
  for (const [k, v] of Object.entries(secrets)) {
    masked[k] = maskSecret(v);
  }
  return masked;
}
