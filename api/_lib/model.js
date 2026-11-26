import { createHash } from 'node:crypto';

const list = (v) =>
  String(v ?? '')
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const str = (v) => String(v ?? '').trim();

// Sheet times are typed as Davos local time ("2027-01-19 10:00").
// Davos is on CET (UTC+01:00) for the whole of January.
export function toIso(value) {
  const v = str(value);
  if (!v) return null;
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(v)) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s = '00'] = m;
  const date = new Date(`${y}-${mo}-${d}T${h.padStart(2, '0')}:${mi}:${s}+01:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const STATUSES = new Set(['confirmed', 'pending', 'cancelled']);

export function normalize(raw) {
  const ministers = (raw.ministers || [])
    .filter((r) => str(r.id))
    .map((r) => ({
      id: str(r.id),
      name: str(r.name),
      title: str(r.title),
      country: str(r.country),
      ministry: str(r.ministry),
      photoUrl: str(r.photoUrl),
    }));

  const requesters = (raw.requesters || [])
    .filter((r) => str(r.id) && str(r.email))
    .map((r) => ({
      id: str(r.id),
      name: str(r.name),
      email: str(r.email).toLowerCase(),
      organisation: str(r.organisation || r.organization),
      accessCode: str(r.accessCode).toUpperCase(),
    }));

  const warnings = [];
  const meetings = [];
  for (const r of raw.meetings || []) {
    const id = str(r.id);
    if (!id) continue;
    const start = toIso(r.start);
    const end = toIso(r.end);
    if (!start || !end) {
      warnings.push(`Meeting ${id}: start/end is missing or not in "YYYY-MM-DD HH:MM" format, so it is hidden`);
      continue;
    }
    const status = str(r.status).toLowerCase();
    meetings.push({
      id,
      ministerIds: list(r.ministerIds),
      requesterIds: list(r.requesterIds),
      start,
      end,
      venue: str(r.venue),
      room: str(r.room),
      address: str(r.address),
      mapUrl: str(r.mapUrl),
      topic: str(r.topic),
      agenda: str(r.agenda),
      briefing: str(r.briefing),
      contactName: str(r.contactName),
      contactPhone: str(r.contactPhone),
      contactEmail: str(r.contactEmail),
      status: STATUSES.has(status) ? status : 'pending',
      updatedAt: str(r.updatedAt),
    });
  }
  meetings.sort((a, b) => a.start.localeCompare(b.start));
  return { ministers, requesters, meetings, warnings };
}

// What a requester may see about one meeting: other attendees' names and
// organisations only, never their emails or access codes.
export function meetingForRequester(meeting, data, requesterId) {
  const ministerById = new Map(data.ministers.map((m) => [m.id, m]));
  const requesterById = new Map(data.requesters.map((r) => [r.id, r]));
  const { requesterIds, ministerIds, ...rest } = meeting;
  return {
    ...rest,
    ministers: ministerIds.map((id) => ministerById.get(id)).filter(Boolean),
    attendees: requesterIds
      .map((id) => requesterById.get(id))
      .filter(Boolean)
      .map((r) => ({ name: r.name, organisation: r.organisation, isYou: r.id === requesterId })),
  };
}

export function versionOf(value) {
  return createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 12);
}

// Double bookings: the same minister or requester in two overlapping,
// non-cancelled meetings.
export function findConflicts(data) {
  const ministerById = new Map(data.ministers.map((m) => [m.id, m]));
  const requesterById = new Map(data.requesters.map((r) => [r.id, r]));
  const byPerson = new Map();
  const add = (key, label, m) => {
    if (!byPerson.has(key)) byPerson.set(key, { label, meetings: [] });
    byPerson.get(key).meetings.push(m);
  };
  for (const m of data.meetings) {
    if (m.status === 'cancelled') continue;
    m.ministerIds.forEach((id) => add(`m:${id}`, ministerById.get(id)?.name || id, m));
    m.requesterIds.forEach((id) => add(`r:${id}`, requesterById.get(id)?.name || id, m));
  }
  const conflicts = [];
  for (const [key, { label, meetings }] of byPerson) {
    const sorted = [...meetings].sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length && sorted[j].start < sorted[i].end; j++) {
        conflicts.push({
          kind: key.startsWith('m:') ? 'minister' : 'requester',
          person: label,
          meetingIds: [sorted[i].id, sorted[j].id],
        });
      }
    }
  }
  return conflicts;
}

// Ministers / requesters referenced by a meeting but missing from their tab.
export function findBrokenRefs(data) {
  const ministerIds = new Set(data.ministers.map((m) => m.id));
  const requesterIds = new Set(data.requesters.map((r) => r.id));
  const out = [];
  for (const m of data.meetings) {
    m.ministerIds.filter((id) => !ministerIds.has(id)).forEach((id) => out.push(`Meeting ${m.id}: unknown minister ID "${id}"`));
    m.requesterIds.filter((id) => !requesterIds.has(id)).forEach((id) => out.push(`Meeting ${m.id}: unknown requester ID "${id}"`));
  }
  return out;
}
