import { agenda } from '../data/agenda.js';
import { getStartup } from '../data/startups.js';

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="section-title on-grad">
      <p class="h1">Forum Day Agenda</p>
      <p class="muted" style="margin-top:6px;font-size:13px;color:var(--on-grad-2)">Full schedule · Startup pitches &amp; events</p>
    </div>
    <div class="agenda-timeline">
      ${agenda
        .map((item) => {
          if (item.type === 'pitch') {
            const s = getStartup(item.startupId);
            return `
            <div class="agenda-item pitch" data-id="${s.id}">
              <span class="agenda-time-pill">${item.time}</span>
              <div class="content">
                <div class="title">${s.name}</div>
                <div class="desc">${s.tagline}</div>
                <span class="pitch-tag">${s.sector} · ${s.metrics.stage}</span>
              </div>
            </div>`;
          }
          return `
            <div class="agenda-item">
              <span class="agenda-time-pill">${item.time}</span>
              <div class="content">
                <div class="title">${item.title}</div>
                <div class="desc">${item.desc}</div>
              </div>
            </div>`;
        })
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-id]').forEach((el) => {
    el.addEventListener('click', () => ctx.navigate(`/startup/${el.dataset.id}`));
  });
}
