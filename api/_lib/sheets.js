import { createSign } from 'node:crypto';

// Reads the three tabs (Ministers, Requesters, Meetings) of the AP Globale
// Davos Google Sheet with a read-only service account. See DAVOS.md.

export function sheetConfigured() {
  return Boolean(process.env.GOOGLE_SHEET_ID && process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
let tokenCache = null;

async function accessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const sa = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`Google auth failed (${res.status})`);
  const body = await res.json();
  tokenCache = { token: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
  return tokenCache.token;
}

// "Minister IDs" -> "ministerIds", "Access Code" -> "accessCode"
export function headerKey(h) {
  return String(h)
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w))
    .join('');
}

export function rowsToObjects(values = []) {
  const [header = [], ...rows] = values;
  const keys = header.map(headerKey);
  return rows.map((row) => Object.fromEntries(keys.map((k, i) => [k, row[i] ?? ''])));
}

const TABS = ['Ministers', 'Requesters', 'Meetings'];

export async function fetchSheetData() {
  const token = await accessToken();
  const params = new URLSearchParams();
  TABS.forEach((t) => params.append('ranges', `${t}!A:Z`));
  const id = encodeURIComponent(process.env.GOOGLE_SHEET_ID);
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchGet?${params}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Google Sheets read failed (${res.status})`);
  const body = await res.json();
  const [ministers, requesters, meetings] = body.valueRanges.map((vr) => rowsToObjects(vr.values));
  return { ministers, requesters, meetings };
}
