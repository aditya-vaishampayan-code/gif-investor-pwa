import { getSession, setSession, getCache, setCache, addUnseen, clearDavos, alertsOn, diffMeetings } from './store.js';
import { ministerLine, eventTime, dayLabel, dayKey } from './util.js';

const POLL_MS = 60_000;

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(path, {
    method,
    cache: 'no-store',
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  login: (email, code) => request('/api/davos/login', { method: 'POST', body: { email, code } }),
  meetings: (token) => request('/api/davos/meetings', { token }),
  adminLogin: (passcode) => request('/api/davos/admin-login', { method: 'POST', body: { passcode } }),
  admin: (token) => request('/api/davos/admin', { token }),
};

export async function signIn(email, code) {
  const { token, requester } = await api.login(email, code);
  clearDavos();
  setSession({ token, requester });
  return refresh({ notify: false });
}

let inflight = null;

// Pulls the latest schedule, saves it for offline use, records what changed
// and raises a notification for it. Emits `davos:updated` on window.
export function refresh({ notify = true } = {}) {
  if (inflight) return inflight;
  inflight = (async () => {
    const session = getSession();
    if (!session) return null;
    try {
      const data = await api.meetings(session.token);
      const prev = getCache();
      const changes = prev && prev.requesterId === data.requester.id ? diffMeetings(prev.meetings, data.meetings) : [];
      setCache({ requesterId: data.requester.id, meetings: data.meetings, version: data.version, syncedAt: data.syncedAt, fetchedAt: new Date().toISOString() });
      setSession({ ...session, requester: data.requester });
      if (changes.length) {
        addUnseen(changes);
        if (notify) notifyChanges(changes);
      }
      window.dispatchEvent(new CustomEvent('davos:updated', { detail: { changes, ok: true } }));
      return { data, changes };
    } catch (err) {
      if (err.status === 401) {
        clearDavos();
        window.dispatchEvent(new CustomEvent('davos:signedout', { detail: { message: err.message } }));
      } else {
        window.dispatchEvent(new CustomEvent('davos:updated', { detail: { ok: false, error: err } }));
      }
      throw err;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function describe(change) {
  const m = change.meeting;
  const when = `${dayLabel(dayKey(m.start))} ${eventTime(m.start)} CET`;
  const who = ministerLine(m);
  switch (change.kind) {
    case 'new':
      return { title: 'New Davos meeting', body: `${who} · ${when}` };
    case 'cancelled':
      return { title: 'Meeting cancelled', body: `${who} · ${when}` };
    case 'removed':
      return { title: 'Meeting removed from your schedule', body: who };
    default: {
      const what = change.fields.includes('start') || change.fields.includes('end') ? 'Time changed' : change.fields.includes('status') ? 'Status changed' : 'Location changed';
      return { title: `${what}: ${who}`, body: `${when} · ${[m.venue, m.room].filter(Boolean).join(', ')}` };
    }
  }
}

async function notifyChanges(changes) {
  if (!alertsOn() || !('Notification' in window) || Notification.permission !== 'granted') return;
  const items = changes.length > 3
    ? [{ title: 'Your Davos schedule changed', body: `${changes.length} meetings were updated. Tap to review.`, id: null }]
    : changes.map((c) => ({ ...describe(c), id: c.kind === 'removed' ? null : c.id }));
  const reg = await Promise.race([navigator.serviceWorker?.ready, new Promise((r) => setTimeout(r, 1500))]).catch(() => null);
  for (const item of items) {
    const url = item.id ? `#/meetings/${item.id}` : '#/meetings';
    const options = { body: item.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: `davos-${item.id || 'all'}`, data: { url } };
    try {
      if (reg?.showNotification) await reg.showNotification(item.title, options);
      else new Notification(item.title, options);
    } catch {
      /* notifications blocked by the browser */
    }
  }
}

export async function enableAlerts() {
  if (!('Notification' in window)) return 'unsupported';
  const result = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  return result;
}

let polling = false;

// Keeps the schedule fresh while the app is open, and catches up when it is
// brought back to the foreground.
export function startPolling() {
  if (polling) return;
  polling = true;
  const tick = () => {
    if (document.visibilityState === 'visible' && navigator.onLine !== false && getSession()) refresh().catch(() => {});
  };
  setInterval(tick, POLL_MS);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('online', tick);
  tick();
}
