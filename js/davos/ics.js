import { ministerLine } from './util.js';

const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const text = (s) =>
  String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/[,;]/g, (c) => `\\${c}`);

// RFC 5545: lines longer than 75 octets are folded.
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (size + len > (out.length ? 74 : 75)) {
      out.push(current);
      current = '';
      size = 0;
    }
    current += ch;
    size += len;
  }
  out.push(current);
  return out.join('\r\n ');
}

function vevent(m) {
  const ministers = m.ministers.map((x) => `${x.name}, ${x.title}${x.country ? `, ${x.country}` : ''}`).join('\n');
  const description = [
    ministers,
    m.topic && `Topic: ${m.topic}`,
    m.agenda,
    m.briefing && `Briefing: ${m.briefing}`,
    m.contactName && `Contact: ${m.contactName}${m.contactPhone ? ` ${m.contactPhone}` : ''}${m.contactEmail ? ` ${m.contactEmail}` : ''}`,
  ]
    .filter(Boolean)
    .join('\n\n');
  const location = [m.venue, m.room, m.address].filter(Boolean).join(', ');
  const status = { confirmed: 'CONFIRMED', pending: 'TENTATIVE', cancelled: 'CANCELLED' }[m.status] || 'TENTATIVE';
  return [
    'BEGIN:VEVENT',
    `UID:${m.id}@apglobale-davos`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(m.start)}`,
    `DTEND:${stamp(m.end)}`,
    `SUMMARY:${text(`Davos: ${ministerLine(m)}`)}`,
    `LOCATION:${text(location)}`,
    `DESCRIPTION:${text(description)}`,
    `STATUS:${status}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Davos meeting in 30 minutes',
    'END:VALARM',
    'END:VEVENT',
  ];
}

export function buildIcs(meetings) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AP Globale//Davos Meetings//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  meetings.forEach((m) => lines.push(...vevent(m)));
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function downloadIcs(meetings, filename) {
  const blob = new Blob([buildIcs(meetings)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
