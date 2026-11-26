import { json, error, bearer, handleError } from '../_lib/http.js';
import { verifyToken, codeFingerprint } from '../_lib/auth.js';
import { loadData } from '../_lib/source.js';
import { meetingForRequester, versionOf } from '../_lib/model.js';

// GET (Bearer requester token) -> only that requester's meetings.
export async function GET(request) {
  try {
    const session = verifyToken(bearer(request), 'requester');
    if (!session) return error(401, 'Please sign in again.');

    const data = await loadData();
    const requester = data.requesters.find((r) => r.id === session.sub);
    // Removed from the sheet, or their access code was changed: revoke.
    if (!requester || codeFingerprint(requester.accessCode) !== session.cf) {
      return error(401, 'Your access has changed. Please sign in again.');
    }

    const meetings = data.meetings
      .filter((m) => m.requesterIds.includes(requester.id))
      .map((m) => meetingForRequester(m, data, requester.id));

    return json({
      requester: { id: requester.id, name: requester.name, organisation: requester.organisation },
      meetings,
      version: versionOf(meetings),
      syncedAt: data.syncedAt,
      stale: data.stale,
    });
  } catch (err) {
    return handleError(err);
  }
}
