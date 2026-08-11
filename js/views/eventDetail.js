import { events } from '../data/events.js';
import { initials } from '../format.js';
import { chevronLeft } from '../components/icons.js';

export function render(container, { slug }, ctx) {
  const event = events[slug];
  if (!event) {
    container.innerHTML = '<div class="center-msg">Event not found.</div>';
    return;
  }

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-link" id="back-btn" type="button">${chevronLeft} Back</button>
    </div>
    <div class="detail-hero">
      <span class="event-hero-badge">Coming Soon</span>
      <p class="muted" style="font-size:13px;margin-bottom:6px">${event.dateLabel}</p>
      <p class="h1">${event.titleLines.join(' ')}</p>
    </div>
    <div class="section">
      <p class="description" style="margin-top:18px">${event.description}</p>

      <div class="info-box">
        <span class="lbl">Venue</span>
        <span class="val">${event.venue.name}<br>${event.venue.detail}</span>
      </div>
      <div class="info-box">
        <span class="lbl">Format</span>
        <span class="val">${event.format.name}<br>${event.format.detail}</span>
      </div>

      ${
        event.lineup.length
          ? `
        <p class="eyebrow" style="margin:22px 0 4px">Confirmed Lineup</p>
        ${event.lineup
          .map(
            (l) => `
          <div class="founder-row">
            <div class="mono mono-sm" style="background:#1B1714;color:#FFFFFF">${initials(l.name)}</div>
            <div class="info">
              <div class="name">${l.name}</div>
              <div class="role">${l.stage}</div>
            </div>
          </div>`
          )
          .join('')}
      `
          : ''
      }

      <div class="ticket-card" style="margin:22px 0 0;padding:16px">
        <p class="ready" style="margin-bottom:0">Your ticket is ready. ${event.readyLabel}.</p>
        <div class="code-box" style="margin-top:12px">
          <p class="lbl">GATE ENTRY CODE</p>
          <p class="code">${event.gateCode}</p>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#back-btn').addEventListener('click', () => history.back());
}
