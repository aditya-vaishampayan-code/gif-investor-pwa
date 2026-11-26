import { json, error, readJson, handleError } from '../_lib/http.js';
import { signToken, safeEqual, adminPasscode, tooManyAttempts, recordFailure } from '../_lib/auth.js';

// POST { passcode } -> { token }   (admin session lasts 12 hours)
export async function POST(request) {
  try {
    const body = await readJson(request);
    const passcode = String(body?.passcode ?? '');
    if (tooManyAttempts('admin')) return error(429, 'Too many attempts. Please wait 15 minutes.');
    if (!passcode || !safeEqual(passcode, adminPasscode())) {
      recordFailure('admin');
      return error(401, 'Incorrect passcode.');
    }
    return json({ token: signToken({ sub: 'admin', role: 'admin' }, 12 * 3600) });
  } catch (err) {
    return handleError(err);
  }
}
