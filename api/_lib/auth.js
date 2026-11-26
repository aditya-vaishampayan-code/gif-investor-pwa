import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export class ConfigError extends Error {}

const DEV_SECRET = 'local-dev-only-davos-secret';
const DEV_ADMIN_PASSCODE = 'admin-demo';

// Demo mode = running locally, or explicitly enabled on Vercel for review builds.
// Outside demo mode the secret and admin passcode MUST come from env vars.
export function demoMode() {
  return !process.env.VERCEL || process.env.DAVOS_DEMO_MODE === '1';
}

function secret() {
  if (process.env.DAVOS_SESSION_SECRET) return process.env.DAVOS_SESSION_SECRET;
  if (demoMode()) return DEV_SECRET;
  throw new ConfigError('DAVOS_SESSION_SECRET is not set');
}

export function adminPasscode() {
  if (process.env.DAVOS_ADMIN_PASSCODE) return process.env.DAVOS_ADMIN_PASSCODE;
  if (demoMode()) return DEV_ADMIN_PASSCODE;
  throw new ConfigError('DAVOS_ADMIN_PASSCODE is not set');
}

export function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function sign(body) {
  return createHmac('sha256', secret()).update(body).digest('base64url');
}

export function signToken(payload, ttlSeconds) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function verifyToken(token, role) {
  if (typeof token !== 'string') return null;
  const [body, sig] = token.split('.');
  if (!body || !sig || !safeEqual(sig, sign(body))) return null;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload.exp || payload.exp < Date.now() / 1000) return null;
  if (role && payload.role !== role) return null;
  return payload;
}

// Short fingerprint of an access code, stored in the session token so that
// changing someone's code in the sheet signs them out everywhere.
export function codeFingerprint(code) {
  return createHash('sha256').update(String(code).trim().toUpperCase()).digest('base64url').slice(0, 12);
}

// Best-effort brute-force guard. Per serverless instance only, so it slows
// guessing down rather than stopping it outright.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

export function tooManyAttempts(key) {
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((t) => now - t < WINDOW_MS);
  attempts.set(key, recent);
  return recent.length >= MAX_FAILURES;
}

export function recordFailure(key) {
  const list = attempts.get(key) || [];
  list.push(Date.now());
  attempts.set(key, list);
}
