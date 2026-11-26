import { json, error, readJson, handleError } from '../_lib/http.js';
import { signToken, safeEqual, codeFingerprint, tooManyAttempts, recordFailure } from '../_lib/auth.js';
import { loadData } from '../_lib/source.js';

const SESSION_DAYS = 21;

// POST { email, code } -> { token, requester }
export async function POST(request) {
  try {
    const body = await readJson(request);
    const email = String(body?.email ?? '').trim().toLowerCase();
    const code = String(body?.code ?? '').trim().toUpperCase();
    if (!email || !code) return error(400, 'Enter your email and access code.');
    if (tooManyAttempts(email)) return error(429, 'Too many attempts. Please wait 15 minutes and try again.');

    const data = await loadData();
    const requester = data.requesters.find((r) => r.email === email);
    if (!requester || !requester.accessCode || !safeEqual(requester.accessCode, code)) {
      recordFailure(email);
      return error(401, 'That email and access code don’t match our list.');
    }

    const token = signToken(
      { sub: requester.id, role: 'requester', cf: codeFingerprint(requester.accessCode) },
      SESSION_DAYS * 86400
    );
    return json({
      token,
      requester: { id: requester.id, name: requester.name, organisation: requester.organisation },
    });
  } catch (err) {
    return handleError(err);
  }
}
