import { ConfigError } from './auth.js';

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export function error(status, message) {
  return json({ error: message }, status);
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function bearer(request) {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function handleError(err) {
  if (err instanceof ConfigError) {
    console.error('[davos] configuration error:', err.message);
    return error(503, 'Davos meetings are not configured on this server yet.');
  }
  console.error('[davos] unexpected error:', err);
  return error(500, 'Something went wrong. Please try again.');
}
