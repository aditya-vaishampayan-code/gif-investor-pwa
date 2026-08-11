import { getStartup } from '../data/startups.js';
import { getRatings } from '../state.js';
import { amountForScore, formatShort } from '../format.js';
import { arrowLeft } from '../components/icons.js';
import { avatarMarkup, wireAvatar } from '../components/heroTop.js';

export function render(container, params, ctx) {
  const ratings = getRatings();
  const picks = Object.entries(ratings)
    .map(([id, r]) => ({ startup: getStartup(id), ...r }))
    .filter((p) => p.startup)
    .sort((a, b) => b.score - a.score);

  const total = picks.reduce((sum, p) => sum + amountForScore(p.score), 0);

  container.innerHTML = `
    <div class="rate-top">
      <button class="back-circle" id="back-btn" type="button" aria-label="Back">${arrowLeft}</button>
      ${avatarMarkup()}
    </div>
    ${
      picks.length === 0
        ? `
      <div class="empty-state">
        <p class="h2">Rate at least one startup to build your portfolio.</p>
        <button class="btn btn-primary" id="go-gala" type="button" style="display:inline-block;width:auto">Browse Startups</button>
      </div>`
        : `
      <div class="portfolio-total">
        <p class="eyebrow">Total Allocated</p>
        <p class="amt">${formatShort(total)}</p>
        <p class="across">Across ${picks.length} startup${picks.length === 1 ? '' : 's'}</p>
      </div>
      <div class="pick-list">
        ${picks
          .map(
            (p, i) => `
          <div class="pick-row">
            <span class="rank">#${i + 1}</span>
            <div class="info">
              <div class="name">${p.startup.name}</div>
              <div class="sector">${p.startup.sector}</div>
            </div>
            <span class="score">${p.score}/10</span>
            <span class="amt">${formatShort(amountForScore(p.score))}</span>
          </div>`
          )
          .join('')}
      </div>`
    }
  `;

  container.querySelector('#back-btn').addEventListener('click', () => ctx.navigate('/'));
  container.querySelector('#go-gala')?.addEventListener('click', () => ctx.navigate('/gala'));
  wireAvatar(container, ctx);
}
