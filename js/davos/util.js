// Meeting data comes from a spreadsheet, so everything is escaped before it
// is put into HTML.
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const EVENT_TZ = 'Europe/Zurich';
export const EVENT_LABEL = 'WEF Annual Meeting · Davos · 18–22 Jan 2027';

const deviceTz = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || EVENT_TZ;
  } catch {
    return EVENT_TZ;
  }
})();

const timeFmt = (tz) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz });

function tzName(iso, tz) {
  const part = new Intl.DateTimeFormat('en-GB', { timeZone: tz, timeZoneName: 'short' })
    .formatToParts(new Date(iso))
    .find((p) => p.type === 'timeZoneName');
  return part ? part.value : tz;
}

export function eventTime(iso) {
  return timeFmt(EVENT_TZ).format(new Date(iso));
}

// "YYYY-MM-DD" of the meeting in Davos.
export function dayKey(iso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: EVENT_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

export function dayLabel(key, style = 'short') {
  const d = new Date(`${key}T12:00:00Z`);
  const opts = style === 'long'
    ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }
    : { weekday: 'short', day: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-GB', opts).format(d);
}

// Both clocks: Davos (CET) always, plus the phone's own zone when it differs.
export function timeRange(meeting) {
  const davos = `${eventTime(meeting.start)}–${eventTime(meeting.end)}`;
  const davosZone = tzName(meeting.start, EVENT_TZ);
  const localStart = timeFmt(deviceTz).format(new Date(meeting.start));
  const sameClock = localStart === eventTime(meeting.start) && dayKey(meeting.start) === localDayKey(meeting.start);
  const local = sameClock
    ? null
    : `${localStart}–${timeFmt(deviceTz).format(new Date(meeting.end))} ${tzName(meeting.start, deviceTz)}${
        localDayKey(meeting.start) !== dayKey(meeting.start) ? ` (${localDayLabel(meeting.start)})` : ''
      }`;
  return { davos, davosZone, local };
}

function localDayKey(iso) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: deviceTz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

function localDayLabel(iso) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: deviceTz }).format(new Date(iso));
}

export function clockTime(iso) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(iso));
}

export function ministerLine(meeting) {
  return meeting.ministers.map((m) => m.name).join(' & ') || 'Minister to be confirmed';
}

export function mapsUrl(meeting) {
  if (meeting.mapUrl && /^https:\/\//i.test(meeting.mapUrl)) return meeting.mapUrl;
  const q = [meeting.venue, meeting.address].filter(Boolean).join(', ');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

export const STATUS_LABEL = { confirmed: 'Confirmed', pending: 'Pending confirmation', cancelled: 'Cancelled' };
