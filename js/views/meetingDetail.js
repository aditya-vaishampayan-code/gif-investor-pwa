import { getSession, getCache, getUnseen, markSeen } from '../davos/store.js';
import { refresh } from '../davos/sync.js';
import { esc, dayKey, dayLabel, timeRange, ministerLine, mapsUrl, STATUS_LABEL } from '../davos/util.js';
import { downloadIcs } from '../davos/ics.js';
import { initials } from '../format.js';
import { arrowLeft } from '../components/icons.js';

export function render(container, { id }, ctx) {
  if (!getSession()) {
    ctx.navigate('/meetings');
    return;
  }
  const path = `/meetings/${encodeURIComponent(id)}`;
  // Read the "what changed" flag once, so the note stays visible while the
  // person is on this page even though opening it marks the change as seen.
  let change = getUnseen()[id];
  markSeen(id);
  const draw = () => {
    if (location.hash.replace(/^#/, '') !== path) {
      window.removeEventListener('davos:updated', draw);
      return;
    }
    change = getUnseen()[id] || change;
    markSeen(id);
    const meeting = getCache()?.meetings.find((m) => m.id === id);
    drawMeeting(container, ctx, meeting, change);
  };
  window.addEventListener('davos:updated', draw);
  draw();
  refresh().catch(() => {});
}

function drawMeeting(container, ctx, m, change) {
  if (!m) {
    container.innerHTML = `
      <div class="rate-top"><button class="back-circle" id="back-btn" type="button" aria-label="Back to meetings">${arrowLeft}</button></div>
      <div class="empty-state"><h1 class="h2">Meeting not found</h1><p>It may have been removed from your schedule.</p></div>`;
    container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/meetings'));
    return;
  }

  const t = timeRange(m);
  const map = mapsUrl(m);
  const others = m.attendees.filter((a) => !a.isYou);

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-circle" id="back-btn" type="button" aria-label="Back to meetings">${arrowLeft}</button>
    </div>

    <div class="ticket-hero mtg-hero">
      <div class="head">
        <span class="live-row"><span class="live-dot"></span><span class="status-label">${esc(dayLabel(dayKey(m.start), 'long').toUpperCase())}</span></span>
        <span class="mtg-status mtg-status-${esc(m.status)}">${esc(STATUS_LABEL[m.status] || m.status)}</span>
      </div>
      ${change ? `<p class="mtg-changed-note">${change === 'new' ? 'Newly added to your schedule' : change === 'cancelled' ? 'This meeting was just cancelled' : 'Details changed since you last looked'}</p>` : ''}
      <h1 class="name${m.status === 'cancelled' ? ' struck' : ''}">${esc(ministerLine(m))}${m.status === 'cancelled' ? ' <span class="sr-only">(cancelled)</span>' : ''}</h1>
      ${m.ministers
        .map((x) => `<p class="date" style="border:none;padding-bottom:0">${esc([x.title, x.ministry, x.country].filter(Boolean).join(' · '))}</p>`)
        .join('')}
      <div class="mtg-when">
        <p class="big">${esc(t.davos)} <span>${esc(t.davosZone)} · Davos</span></p>
        ${t.local ? `<p class="local">${esc(t.local)} · your time</p>` : ''}
      </div>
    </div>

    <div class="mtg-section">
      <h2 class="eyebrow">Where</h2>
      <p class="mtg-strong">${esc(m.venue || 'Venue to be confirmed')}</p>
      ${m.room ? `<p class="mtg-text">${esc(m.room)}</p>` : ''}
      ${m.address ? `<p class="mtg-text muted">${esc(m.address)}</p>` : ''}
      ${map ? `<a class="btn btn-outline mtg-btn" href="${esc(map)}" target="_blank" rel="noopener">Open in Maps</a>` : ''}
    </div>

    ${
      m.topic || m.agenda
        ? `
    <div class="mtg-section">
      <h2 class="eyebrow">Topic &amp; agenda</h2>
      ${m.topic ? `<p class="mtg-strong">${esc(m.topic)}</p>` : ''}
      ${m.agenda ? `<p class="mtg-text">${esc(m.agenda)}</p>` : ''}
    </div>`
        : ''
    }

    ${
      m.briefing
        ? `
    <div class="mtg-section">
      <h2 class="eyebrow">Briefing notes</h2>
      <p class="mtg-text">${esc(m.briefing)}</p>
    </div>`
        : ''
    }

    <div class="mtg-section">
      <h2 class="eyebrow">Delegation · ${m.attendees.length} attending</h2>
      ${m.attendees
        .filter((a) => a.isYou)
        .concat(others)
        .map(
          (a, i) => `
        <div class="founder-row">
          <div class="mono mono-sm" style="background:${a.isYou ? 'var(--red-text)' : i % 2 ? 'var(--ink)' : 'var(--orange-text)'};color:#fff">${esc(initials(a.name))}</div>
          <div class="info">
            <div class="name">${esc(a.name)}${a.isYou ? ' <span class="you">(you)</span>' : ''}</div>
            ${a.organisation ? `<div class="role">${esc(a.organisation)}</div>` : ''}
          </div>
        </div>`
        )
        .join('')}
    </div>

    ${
      m.contactName || m.contactPhone || m.contactEmail
        ? `
    <div class="mtg-section">
      <h2 class="eyebrow">AP Globale contact</h2>
      ${m.contactName ? `<p class="mtg-strong">${esc(m.contactName)}</p>` : ''}
      ${m.contactPhone ? `<p class="mtg-text">${esc(m.contactPhone)}</p>` : ''}
      <div class="mtg-contact">
        ${m.contactPhone ? `<a class="btn btn-outline mtg-btn" href="tel:${esc(m.contactPhone.replace(/[^\d+]/g, ''))}">Call</a>` : ''}
        ${m.contactEmail ? `<a class="btn btn-outline mtg-btn" href="mailto:${esc(m.contactEmail)}">Email</a>` : ''}
      </div>
    </div>`
        : ''
    }

    <div class="davos-actions">
      ${m.status !== 'cancelled' ? '<button class="btn btn-primary" id="mtg-ics" type="button">Add to calendar</button>' : ''}
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/meetings'));
  container.querySelector('#mtg-ics')?.addEventListener('click', () => downloadIcs([m], `davos-${m.id}.ics`));
}
