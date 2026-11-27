import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'clinic_session';
export const SESSION_DURATION_SECONDS = 60 * 60 * 8;

export interface SessionPayload {
  sub: string;
  username: string;
  role: 'doctor' | 'receptionist';
  version: number;
  exp: number;
}

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('AUTH_SECRET must be set to at least 32 characters.');
  }
  return secret;
}

export function createSessionToken(payload: SessionPayload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', getSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [encodedPayload, signature, extra] = token.split('.');
  if (!encodedPayload || !signature || extra) return null;

  const expected = createHmac('sha256', getSecret())
    .update(encodedPayload)
    .digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      typeof payload.sub !== 'string' ||
      typeof payload.username !== 'string' ||
      !['doctor', 'receptionist'].includes(payload.role) ||
      !Number.isInteger(payload.version) ||
      !Number.isInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
