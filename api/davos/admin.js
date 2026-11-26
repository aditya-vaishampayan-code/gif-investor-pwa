import { json, error, bearer, handleError } from '../_lib/http.js';
import { verifyToken } from '../_lib/auth.js';
import { loadData } from '../_lib/source.js';
import { findConflicts } from '../_lib/model.js';

// GET (Bearer admin token) -> everything, for the AP Globale Davos team.
export async function GET(request) {
  try {
    if (!verifyToken(bearer(request), 'admin')) return error(401, 'Please sign in again.');
    const data = await loadData();
    const meetingCount = new Map();
    data.meetings.forEach((m) => m.requesterIds.forEach((id) => meetingCount.set(id, (meetingCount.get(id) || 0) + 1)));

    return json({
      source: data.source,
      syncedAt: data.syncedAt,
      stale: data.stale,
      warnings: data.warnings,
      ministers: data.ministers,
      requesters: data.requesters.map((r) => ({ ...r, meetingCount: meetingCount.get(r.id) || 0 })),
      meetings: data.meetings,
      conflicts: findConflicts(data),
    });
  } catch (err) {
    return handleError(err);
  }
}
