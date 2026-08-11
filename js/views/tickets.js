import { tickets } from '../data/tickets.js';

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="section-title">
      <p class="h1">My Tickets</p>
      <p class="muted" style="margin-top:6px;font-size:13px">${tickets.length} Upcoming Events</p>
    </div>
    <div style="padding-top:8px">
      ${tickets
        .map((t) => {
          if (t.status === 'live') {
            return `
            <div class="ticket-card">
              <div class="status-row"><span class="live-dot-sm"></span><span class="status-label">Live Tonight</span></div>
              <p class="h3">${t.name}</p>
              <p class="date">${t.dateLabel}</p>
              <div class="code-box">
                <p class="lbl">GATE ENTRY CODE</p>
                <p class="code">${t.gateCode}</p>
              </div>
            </div>`;
          }
          return `
            <button class="ticket-card" data-slug="${t.eventSlug}" type="button" style="display:block;width:calc(100% - 40px);text-align:left">
              <div class="status-row"><span class="status-label upcoming">Upcoming</span></div>
              <p class="h3">${t.name}</p>
              <p class="date">${t.dateLabel}</p>
              <p class="ready">${t.readyLabel}</p>
            </button>`;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-slug]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/event/${el.dataset.slug}`));
  });
}
