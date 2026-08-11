import { agenda } from '../data/agenda.js';
import { getStartup } from '../data/startups.js';

export function render(container, params, ctx) {
  container.innerHTML = `
    <div class="section-title">
      <p class="h1">Forum Day Agenda</p>
      <p class="muted" style="margin-top:6px;font-size:13px">Full schedule · Startup pitches &amp; events</p>
    </div>
    <div style="padding-top:8px">
      ${agenda
        .map((item) => {
          if (item.type === 'pitch') {
            const s = getStartup(item.startupId);
            return `
            <button class="agenda-item pitch" data-id="${s.id}" type="button" style="width:100%;background:none;border:none;text-align:left">
              <span class="time">${item.time}</span>
              <div class="content">
                <div class="mono mono-sm" style="background:${s.monoBg};color:${s.monoFg}">${s.monogram}</div>
                <div>
                  <div class="title">${s.name}</div>
                  <div class="pitch-sub">${s.tagline}</div>
                  <div class="pitch-sub">${s.sector} · ${s.metrics.stage}</div>
                </div>
              </div>
            </button>`;
          }
          return `
            <div class="agenda-item">
              <span class="time">${item.time}</span>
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
