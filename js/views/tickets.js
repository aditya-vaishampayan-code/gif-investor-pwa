import { tickets } from '../data/tickets.js';
import { fakeQr } from '../format.js';

export function render(container, params, ctx) {
  const live = tickets.find((t) => t.status === 'live');
  const upcoming = tickets.filter((t) => t.status !== 'live');

  container.innerHTML = `
    <div class="section-title on-grad">
      <p class="h1">My Tickets</p>
      <p class="muted" style="margin-top:6px;font-size:13px;color:var(--on-grad-2)">${tickets.length} Upcoming Events</p>
    </div>
    ${
      live
        ? `
    <div class="ticket-hero">
      <div class="head">
        <span class="live-row"><span class="live-dot"></span><span class="status-label">Live Tonight</span></span>
      </div>
      <p class="name">${live.name}</p>
      <p class="date">${live.dateLabel}</p>
      <div class="qr-fake">${fakeQr(live.gateCode)}</div>
      <div class="code-wrap">
        <p class="code-lbl">GATE ENTRY CODE</p>
        <p class="code">${live.gateCode}</p>
      </div>
    </div>`
        : ''
    }
    <div class="upcoming-title">
      <p class="eyebrow eyebrow-on-grad">Upcoming</p>
    </div>
    ${upcoming
      .map(
        (t) => `
      <button class="upcoming-row" data-slug="${t.eventSlug}" type="button">
        <div class="photo photo-mood-night thumb"></div>
        <div class="info">
          <span class="tag">UPCOMING</span>
          <p class="name">${t.name}</p>
          <p class="date">${t.dateLabel}</p>
        </div>
        <div class="ready">
          <div class="ticket-icon">🎟</div>
          ${t.readyLabel}
        </div>
      </button>`
      )
      .join('')}
  `;

  container.querySelectorAll('[data-slug]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/event/${el.dataset.slug}`));
  });
}
