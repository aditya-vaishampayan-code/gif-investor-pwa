// Davos session + offline copy of the schedule, kept on this device only.
const SESSION_KEY = 'davos_session';
const CACHE_KEY = 'davos_cache';
const UNSEEN_KEY = 'davos_unseen';
const ALERTS_KEY = 'davos_alerts';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the app still works online */
  }
}

export const getSession = () => read(SESSION_KEY, null);
export const setSession = (s) => write(SESSION_KEY, s);

export function clearDavos() {
  [SESSION_KEY, CACHE_KEY, UNSEEN_KEY].forEach((k) => write(k, null));
}

export const getCache = () => read(CACHE_KEY, null);
export const setCache = (c) => write(CACHE_KEY, c);

// meetingId -> 'new' | 'updated' | 'cancelled'
export const getUnseen = () => read(UNSEEN_KEY, {});
export function addUnseen(changes) {
  const unseen = getUnseen();
  changes.forEach((c) => {
    if (c.kind !== 'removed') unseen[c.id] = c.kind;
  });
  write(UNSEEN_KEY, unseen);
}
export function markSeen(id) {
  const unseen = getUnseen();
  if (unseen[id]) {
    delete unseen[id];
    write(UNSEEN_KEY, unseen);
  }
}

export const alertsOn = () => read(ALERTS_KEY, false) === true;
export const setAlerts = (on) => write(ALERTS_KEY, on);

const FIELDS = ['start', 'end', 'venue', 'room', 'address', 'status'];

// What changed between two copies of the schedule, in words a person cares about.
export function diffMeetings(before, after) {
  const old = new Map(before.map((m) => [m.id, m]));
  const changes = [];
  for (const m of after) {
    const prev = old.get(m.id);
    if (!prev) {
      changes.push({ id: m.id, kind: 'new', meeting: m });
    } else if (m.status === 'cancelled' && prev.status !== 'cancelled') {
      changes.push({ id: m.id, kind: 'cancelled', meeting: m });
    } else {
      const fields = FIELDS.filter((f) => prev[f] !== m[f]);
      if (fields.length) changes.push({ id: m.id, kind: 'updated', fields, meeting: m });
    }
    old.delete(m.id);
  }
  for (const m of old.values()) changes.push({ id: m.id, kind: 'removed', meeting: m });
  return changes;
}
